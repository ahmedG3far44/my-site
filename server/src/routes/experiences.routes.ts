import { Router, Request, Response, NextFunction } from 'express';
import { Experience } from '../models/Experience';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { experienceSchema, reorderSchema } from '../schemas/validation';

const router = Router();

// GET /api/experiences
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await Experience.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/experiences
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(experienceSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const count = await Experience.countDocuments();
      const created = await Experience.create({
        ...req.body,
        order: req.body.order ?? count,
      });
      res.status(201).json({ success: true, message: 'Experience entry created.', data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/experiences/reorder
router.patch(
  '/reorder',
  authenticate,
  authorize('admin'),
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ids } = req.body as { ids: string[] };
      await Promise.all(
        ids.map((id, index) => Experience.findByIdAndUpdate(id, { order: index }))
      );
      const items = await Experience.find().sort({ order: 1, createdAt: -1 });
      res.json({ success: true, message: 'Experience entries reordered.', data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/experiences/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(experienceSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await Experience.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Experience entry not found.' });
        return;
      }
      res.json({ success: true, message: 'Experience entry updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/experiences/:id
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await Experience.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Experience entry not found.' });
        return;
      }
      res.json({ success: true, message: 'Experience entry deleted.', data: deleted });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
