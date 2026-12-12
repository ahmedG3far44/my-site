import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { About } from '../models/About';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { aboutSchema, customToolSchema } from '../schemas/validation';
import { deleteUploadedAsset } from '../utils/mediaCleanup';

const router = Router();

// GET /api/about
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const about = await About.findOne();
    res.json({ success: true, data: about });
  } catch (err) {
    next(err);
  }
});

// PUT /api/about
router.put(
  '/',
  authenticate,
  authorize('admin'),
  validate(aboutSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await About.findOneAndUpdate(
        {},
        {
          $set: req.body,
          $unset: {
            bio: '',
            headline: '',
            subheadline: '',
            status: '',
            ctaLabel: '',
            ctaSection: '',
            currentlyBuildingTitle: '',
            currentlyBuildingDesc: '',
            currentlyBuildingUrl: '',
            metrics: '',
          },
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          strict: false,
        }
      );
      res.json({ success: true, message: 'About section updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/about/custom-tools — Add a new custom tool with optional uploaded logo
router.post(
  '/custom-tools',
  authenticate,
  authorize('admin'),
  validate(customToolSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, logoUrl = '', logoPublicId = '', visible = true } = req.body;
      const newTool = {
        id: `tool-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        name,
        logoUrl,
        logoPublicId,
        visible,
      };

      const updated = await About.findOneAndUpdate(
        {},
        { $push: { customTools: newTool } },
        { new: true }
      );

      res.status(201).json({
        success: true,
        message: `Added custom tool "${name}".`,
        data: updated,
        tool: newTool,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/about/custom-tools/:id — Edit custom tool name, logo, or visibility (deletes old logo if replaced)
router.put(
  '/custom-tools/:id',
  authenticate,
  authorize('admin'),
  validate(customToolSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const toolId = req.params.id;
      const about = await About.findOne();
      if (!about) {
        res.status(404).json({ success: false, message: 'About document not found.' });
        return;
      }

      const idx = (about.customTools || []).findIndex((t) => t.id === toolId);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Custom tool not found.' });
        return;
      }

      const existing = about.customTools[idx];
      const { name, logoUrl = '', logoPublicId = '', visible = true } = req.body;

      // Clean up old uploaded logo if it was replaced or removed
      const logoChanged = existing.logoUrl && existing.logoUrl !== logoUrl;
      if (logoChanged) {
        await deleteUploadedAsset({
          publicId: existing.logoPublicId,
          url: existing.logoUrl,
          resourceType: 'image',
        });
      }

      about.customTools[idx] = {
        id: existing.id,
        name,
        logoUrl,
        logoPublicId: logoUrl ? logoPublicId || (logoChanged ? '' : existing.logoPublicId) : '',
        visible,
      };

      await about.save();

      res.json({
        success: true,
        message: `Updated custom tool "${name}".`,
        data: about,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/about/custom-tools/:id/visibility — Quick show/hide toggle
router.patch(
  '/custom-tools/:id/visibility',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const toolId = req.params.id;
      const about = await About.findOne();
      if (!about) {
        res.status(404).json({ success: false, message: 'About document not found.' });
        return;
      }

      const idx = (about.customTools || []).findIndex((t) => t.id === toolId);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Custom tool not found.' });
        return;
      }

      const nextVisible =
        typeof req.body?.visible === 'boolean' ? req.body.visible : !about.customTools[idx].visible;
      about.customTools[idx].visible = nextVisible;
      await about.save();

      res.json({
        success: true,
        message: `"${about.customTools[idx].name}" is now ${nextVisible ? 'visible' : 'hidden'}.`,
        data: about,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/about/custom-tools/:id — Deletes custom tool from DB AND deletes its uploaded logo asset
router.delete(
  '/custom-tools/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const toolId = req.params.id;
      const about = await About.findOne();
      if (!about) {
        res.status(404).json({ success: false, message: 'About document not found.' });
        return;
      }

      const target = (about.customTools || []).find((t) => t.id === toolId);
      if (!target) {
        res.status(404).json({ success: false, message: 'Custom tool not found.' });
        return;
      }

      let deletedAsset = false;
      if (target.logoUrl || target.logoPublicId) {
        deletedAsset = await deleteUploadedAsset({
          publicId: target.logoPublicId,
          url: target.logoUrl,
          resourceType: 'image',
        });
      }

      about.customTools = about.customTools.filter((t) => t.id !== toolId);
      await about.save();

      res.json({
        success: true,
        message: `Deleted "${target.name}"${deletedAsset ? ' and removed uploaded logo' : ''}.`,
        deletedAsset,
        data: about,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
