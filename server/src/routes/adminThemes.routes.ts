import { Router, Request, Response, NextFunction } from 'express';
import { AdminTheme, IAdminThemeColors } from '../models/AdminTheme';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { adminThemeSchema } from '../schemas/validation';

const router = Router();

// GET /api/admin-themes/active — Public read-only active admin theme colors (used for auth check / login screens)
router.get('/active', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const activeTheme =
      (await AdminTheme.findOne({ isActive: true }).select('name colors isActive isPreset')) ||
      (await AdminTheme.findOne().sort({ isPreset: -1, createdAt: 1 }).select('name colors isActive isPreset'));

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      data: {
        activeTheme: activeTheme || null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin-themes — List all admin themes (stored in MongoDB)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
      const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;
      res.json({
        success: true,
        data: {
          themes,
          activeTheme,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/admin-themes — Create a new custom admin theme in MongoDB (optionally activate)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(adminThemeSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name, colors, activate } = req.body as {
        name: string;
        colors: IAdminThemeColors;
        activate?: boolean;
      };

      if (activate) {
        await AdminTheme.updateMany({}, { $set: { isActive: false } });
      }

      const created = await AdminTheme.create({
        name,
        colors,
        isPreset: false,
        isActive: Boolean(activate),
      });

      const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
      const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

      res.status(201).json({
        success: true,
        message: `Theme "${name}" saved to database.`,
        data: {
          theme: created,
          themes,
          activeTheme,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/admin-themes/:id — Edit a custom admin theme in MongoDB
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(adminThemeSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const existing = await AdminTheme.findById(req.params.id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Admin theme not found.' });
        return;
      }

      if (existing.isPreset) {
        res.status(400).json({
          success: false,
          message: 'Built-in preset themes cannot be overwritten. Create a custom theme instead.',
        });
        return;
      }

      const { name, colors, activate } = req.body as {
        name: string;
        colors: IAdminThemeColors;
        activate?: boolean;
      };

      if (activate) {
        await AdminTheme.updateMany({ _id: { $ne: existing._id } }, { $set: { isActive: false } });
        existing.isActive = true;
      }

      existing.name = name;
      existing.colors = colors;
      await existing.save();

      const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
      const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

      res.json({
        success: true,
        message: `Theme "${name}" updated.`,
        data: {
          theme: existing,
          themes,
          activeTheme,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/admin-themes/:id/activate — Switch active admin theme in MongoDB
router.patch(
  '/:id/activate',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const target = await AdminTheme.findById(req.params.id);
      if (!target) {
        res.status(404).json({ success: false, message: 'Admin theme not found.' });
        return;
      }

      await AdminTheme.updateMany({}, { $set: { isActive: false } });
      target.isActive = true;
      await target.save();

      const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });

      res.json({
        success: true,
        message: `Switched admin theme to "${target.name}".`,
        data: {
          themes,
          activeTheme: target,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/admin-themes/:id — Delete a custom admin theme from MongoDB
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const target = await AdminTheme.findById(req.params.id);
      if (!target) {
        res.status(404).json({ success: false, message: 'Admin theme not found.' });
        return;
      }

      if (target.isPreset) {
        res.status(400).json({
          success: false,
          message: 'Built-in preset themes cannot be deleted.',
        });
        return;
      }

      const wasActive = target.isActive;
      await target.deleteOne();

      if (wasActive) {
        const fallback = await AdminTheme.findOne({ isPreset: true }).sort({ createdAt: 1 });
        if (fallback) {
          fallback.isActive = true;
          await fallback.save();
        }
      }

      const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
      const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

      res.json({
        success: true,
        message: `Deleted theme "${target.name}".`,
        data: {
          themes,
          activeTheme,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
