import { Router, Request, Response, NextFunction } from 'express';
import { SiteConfig, IWallpaperItem } from '../models/SiteConfig';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { siteConfigSchema, seoConfigSchema, wallpaperCreateSchema } from '../schemas/validation';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { deleteUploadedAsset } from '../utils/mediaCleanup';

const router = Router();

// GET /api/config
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const config = await SiteConfig.findOne();
    res.json({ success: true, data: config });
  } catch (err) {
    next(err);
  }
});

// PUT /api/config
router.put(
  '/',
  authenticate,
  authorize('admin'),
  validate(siteConfigSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await SiteConfig.findOneAndUpdate({}, req.body, {
        new: true,
        upsert: true,
        runValidators: true,
      });
      res.json({ success: true, message: 'Site configuration updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/config/seo — Update SEO meta tags, browser tab title & favicon icon
router.put(
  '/seo',
  authenticate,
  authorize('admin'),
  validate(seoConfigSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await SiteConfig.findOneAndUpdate(
        {},
        { $set: { seo: req.body } },
        { new: true, upsert: true, runValidators: true }
      );
      res.json({
        success: true,
        message: 'SEO meta tags, tab title & tab icon updated.',
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/config/wallpapers — Immediately persist an uploaded custom wallpaper to MongoDB
router.post(
  '/wallpapers',
  authenticate,
  authorize('admin'),
  validate(wallpaperCreateSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id, name, url, publicId, mediaType, setActive } = req.body as {
        id?: string;
        name: string;
        url: string;
        publicId: string;
        mediaType: 'image' | 'video';
        setActive: boolean;
      };

      const config = await SiteConfig.findOne();
      if (!config) {
        res.status(404).json({ success: false, message: 'Site configuration not found.' });
        return;
      }

      const wallpaperId = id || `custom-${Date.now()}`;
      const existing = config.wallpapers.find(
        (w) => w.url === url || (publicId && w.publicId === publicId)
      );

      if (existing) {
        existing.name = name;
        if (setActive) {
          config.activeWallpaperId = existing.id;
        }
      } else {
        const newItem: IWallpaperItem = {
          id: wallpaperId,
          name,
          url,
          isPreset: false,
          publicId: publicId || '',
          mediaType: mediaType === 'video' ? 'video' : 'image',
        };
        config.wallpapers.push(newItem);
        if (setActive) {
          config.activeWallpaperId = wallpaperId;
        }
      }

      await config.save();
      res.status(201).json({
        success: true,
        message: `Wallpaper "${name}" saved to database.`,
        data: config,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/config/wallpapers/:id — Immediately remove custom wallpaper from DB & Cloudinary/local storage
router.delete(
  '/wallpapers/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const targetId = String(req.params.id || '');
      const config = await SiteConfig.findOne();
      if (!config) {
        res.status(404).json({ success: false, message: 'Site configuration not found.' });
        return;
      }

      const target = config.wallpapers.find((w) => w.id === targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'Wallpaper not found.' });
        return;
      }

      if (target.isPreset) {
        res.status(400).json({ success: false, message: 'Built-in preset wallpapers cannot be deleted.' });
        return;
      }

      config.wallpapers = config.wallpapers.filter((w) => w.id !== targetId);
      if (config.activeWallpaperId === targetId) {
        config.activeWallpaperId = config.wallpapers[0]?.id || 'preset-aurora';
      }

      await config.save();

      // Best-effort cleanup of uploaded asset from Cloudinary / local disk
      await deleteUploadedAsset({
        publicId: target.publicId,
        url: target.url,
        resourceType: target.mediaType === 'video' ? 'video' : 'image',
      }).catch(() => undefined);

      res.json({
        success: true,
        message: `Wallpaper "${target.name}" removed.`,
        data: config,
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/config/wallpapers/sync — Recover previously uploaded Cloudinary wallpapers into MongoDB
router.post(
  '/wallpapers/sync',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = await SiteConfig.findOne();
      if (!config) {
        res.status(404).json({ success: false, message: 'Site configuration not found.' });
        return;
      }

      if (!isCloudinaryConfigured) {
        res.json({
          success: true,
          restoredCount: 0,
          message: 'Cloudinary is not configured on the server.',
          data: config,
        });
        return;
      }

      type CloudinaryResource = {
        public_id: string;
        secure_url: string;
        resource_type?: string;
        display_name?: string;
      };

      const fetchByType = async (resourceType: 'image' | 'video'): Promise<CloudinaryResource[]> => {
        try {
          const result = (await cloudinary.api.resources({
            type: 'upload',
            resource_type: resourceType,
            prefix: 'terminal-portfolio/wallpapers',
            max_results: 50,
          })) as { resources?: CloudinaryResource[] };
          return result.resources || [];
        } catch {
          return [];
        }
      };

      const [images, videos] = await Promise.all([fetchByType('image'), fetchByType('video')]);
      const allResources = [
        ...images.map((r) => ({ ...r, mediaType: 'image' as const })),
        ...videos.map((r) => ({ ...r, mediaType: 'video' as const })),
      ];

      let restoredCount = 0;
      for (const asset of allResources) {
        const alreadySaved = config.wallpapers.some(
          (w) => w.publicId === asset.public_id || w.url === asset.secure_url
        );
        if (!alreadySaved) {
          const baseName =
            asset.display_name ||
            asset.public_id.split('/').pop() ||
            `Wallpaper ${config.wallpapers.length + 1}`;
          config.wallpapers.push({
            id: `custom-${Buffer.from(asset.public_id).toString('hex').slice(0, 16)}`,
            name: baseName.slice(0, 60),
            url: asset.secure_url,
            isPreset: false,
            publicId: asset.public_id,
            mediaType: asset.mediaType,
          });
          restoredCount += 1;
        }
      }

      if (restoredCount > 0) {
        await config.save();
      }

      res.json({
        success: true,
        restoredCount,
        message:
          restoredCount > 0
            ? `Restored ${restoredCount} previously uploaded wallpaper${restoredCount === 1 ? '' : 's'} from Cloudinary.`
            : 'All Cloudinary wallpapers are already synced in your database.',
        data: config,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
