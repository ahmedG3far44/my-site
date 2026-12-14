import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { SiteConfig, ISiteConfig, IWallpaperItem } from '../models/SiteConfig';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  appearancePatchSchema,
  seoConfigSchema,
  siteConfigSchema,
  wallpaperCreateSchema,
} from '../schemas/validation';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { deleteUploadedAsset } from '../utils/mediaCleanup';

const router = Router();

export function buildUniqueWallpaperId(key: string): string {
  return `custom-${crypto.createHash('sha256').update(key).digest('hex').slice(0, 16)}`;
}

/**
 * Repairs any duplicate wallpaper IDs (such as legacy prefix-sliced IDs from Cloudinary sync)
 * so every wallpaper in SiteConfig has a strictly unique ID and can be individually selected.
 */
export async function ensureUniqueWallpaperIds(config: ISiteConfig | null): Promise<boolean> {
  if (!config || !Array.isArray(config.wallpapers) || config.wallpapers.length === 0) {
    return false;
  }

  const seenIds = new Set<string>();
  const idCounts = new Map<string, number>();
  for (const wp of config.wallpapers) {
    idCounts.set(wp.id, (idCounts.get(wp.id) || 0) + 1);
  }

  let changed = false;
  const oldActiveId = config.activeWallpaperId;
  let newActiveId = oldActiveId;

  for (let i = 0; i < config.wallpapers.length; i++) {
    const wp = config.wallpapers[i];
    const isDuplicateId = (idCounts.get(wp.id) || 0) > 1;

    if (isDuplicateId || seenIds.has(wp.id)) {
      const seedKey = wp.publicId || wp.url || `${wp.name}-${i}`;
      let nextId = buildUniqueWallpaperId(seedKey);
      let suffix = 1;
      while (seenIds.has(nextId)) {
        nextId = buildUniqueWallpaperId(`${seedKey}-${suffix++}`);
      }

      // Preserve active selection pointing to the first matching wallpaper when repairing
      if (oldActiveId === wp.id && newActiveId === oldActiveId) {
        newActiveId = nextId;
      }

      wp.id = nextId;
      changed = true;
    }

    seenIds.add(wp.id);
  }

  if (!config.wallpapers.some((w) => w.id === newActiveId)) {
    newActiveId = config.wallpapers[0]?.id || 'preset-aurora';
    changed = true;
  }

  if (newActiveId !== config.activeWallpaperId) {
    config.activeWallpaperId = newActiveId;
    changed = true;
  }

  if (changed) {
    config.markModified('wallpapers');
    await config.save();
  }

  return changed;
}

// GET /api/config
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const config = await SiteConfig.findOne();
    await ensureUniqueWallpaperIds(config);
    res.setHeader('Cache-Control', 'no-store');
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
      await ensureUniqueWallpaperIds(updated);
      res.json({ success: true, message: 'Site configuration updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/config/appearance — Live-sync Theme, Dock, Top Bar & Active Wallpaper from top bar menu or Admin
router.patch(
  '/appearance',
  authenticate,
  authorize('admin'),
  validate(appearancePatchSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = await SiteConfig.findOne();
      if (!config) {
        res.status(404).json({ success: false, message: 'Site configuration not found.' });
        return;
      }

      await ensureUniqueWallpaperIds(config);

      if (req.body.theme) {
        config.theme = { ...config.theme, ...req.body.theme };
      }
      if (req.body.dock) {
        config.dock = { ...config.dock, ...req.body.dock };
      }
      if (req.body.topBar) {
        config.topBar = { ...config.topBar, ...req.body.topBar };
      }
      if (req.body.activeWallpaperId) {
        const exists = config.wallpapers.some((w) => w.id === req.body.activeWallpaperId);
        if (!exists) {
          res.status(400).json({
            success: false,
            code: 'INVALID_WALLPAPER_ID',
            message: 'Selected wallpaper does not exist in your library.',
          });
          return;
        }
        config.activeWallpaperId = req.body.activeWallpaperId;
      }

      await config.save();
      res.json({
        success: true,
        message: 'Appearance settings synced.',
        data: config,
      });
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
      const { id, name, url, publicId, mediaType, sizeBytes, setActive } = req.body as {
        id?: string;
        name: string;
        url: string;
        publicId: string;
        mediaType: 'image' | 'video';
        sizeBytes?: number;
        setActive: boolean;
      };

      const config = await SiteConfig.findOne();
      if (!config) {
        res.status(404).json({ success: false, message: 'Site configuration not found.' });
        return;
      }

      await ensureUniqueWallpaperIds(config);

      const wallpaperId =
        id && !config.wallpapers.some((w) => w.id === id)
          ? id
          : buildUniqueWallpaperId(publicId || url || `${Date.now()}-${Math.random()}`);

      const existing = config.wallpapers.find(
        (w) => w.url === url || (publicId && w.publicId === publicId)
      );

      if (existing) {
        existing.name = name;
        if (typeof sizeBytes === 'number' && sizeBytes > 0) {
          existing.sizeBytes = sizeBytes;
        }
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
          sizeBytes: typeof sizeBytes === 'number' && sizeBytes > 0 ? sizeBytes : 0,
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

      await ensureUniqueWallpaperIds(config);

      const target = config.wallpapers.find((w) => w.id === targetId);
      if (!target) {
        res.status(404).json({ success: false, message: 'Wallpaper not found.' });
        return;
      }

      if (target.isPreset) {
        res.status(400).json({
          success: false,
          message: 'Built-in preset wallpapers cannot be deleted.',
        });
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

      const repairedDuplicates = await ensureUniqueWallpaperIds(config);

      if (!isCloudinaryConfigured) {
        res.json({
          success: true,
          restoredCount: 0,
          message: repairedDuplicates
            ? 'Repaired duplicate wallpaper IDs in database.'
            : 'Cloudinary is not configured on the server.',
          data: config,
        });
        return;
      }

      type CloudinaryResource = {
        public_id: string;
        secure_url: string;
        resource_type?: string;
        display_name?: string;
        bytes?: number;
      };

      const fetchByType = async (
        resourceType: 'image' | 'video'
      ): Promise<CloudinaryResource[]> => {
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
      let updatedSizeCount = 0;
      for (const asset of allResources) {
        const existingMatch = config.wallpapers.find(
          (w) => w.publicId === asset.public_id || w.url === asset.secure_url
        );
        if (!existingMatch) {
          const baseName =
            asset.display_name ||
            asset.public_id.split('/').pop() ||
            `Wallpaper ${config.wallpapers.length + 1}`;
          config.wallpapers.push({
            id: buildUniqueWallpaperId(asset.public_id || asset.secure_url),
            name: baseName.slice(0, 60),
            url: asset.secure_url,
            isPreset: false,
            publicId: asset.public_id,
            mediaType: asset.mediaType,
            sizeBytes: typeof asset.bytes === 'number' && asset.bytes > 0 ? asset.bytes : 0,
          });
          restoredCount += 1;
        } else if (
          typeof asset.bytes === 'number' &&
          asset.bytes > 0 &&
          (!existingMatch.sizeBytes || existingMatch.sizeBytes === 0)
        ) {
          existingMatch.sizeBytes = asset.bytes;
          updatedSizeCount += 1;
        }
      }

      if (restoredCount > 0 || updatedSizeCount > 0) {
        await ensureUniqueWallpaperIds(config);
        config.markModified('wallpapers');
        await config.save();
      }

      res.json({
        success: true,
        restoredCount,
        message:
          restoredCount > 0
            ? `Restored ${restoredCount} previously uploaded wallpaper${restoredCount === 1 ? '' : 's'} from Cloudinary.`
            : repairedDuplicates
              ? 'Repaired duplicate wallpaper IDs and synced all Cloudinary wallpapers.'
              : 'All Cloudinary wallpapers are already synced in your database.',
        data: config,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
