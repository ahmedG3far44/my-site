import { Router, Request, Response, NextFunction } from 'express';
import { Education } from '../models/Education';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { educationSchema, reorderSchema } from '../schemas/validation';

const router = Router();

// GET /api/education
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await Education.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/education
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(educationSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const count = await Education.countDocuments();
      const created = await Education.create({
        ...req.body,
        order: req.body.order ?? count,
      });
      res.status(201).json({ success: true, message: 'Education entry created.', data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/education/reorder
router.patch(
  '/reorder',
  authenticate,
  authorize('admin'),
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ids } = req.body as { ids: string[] };
      await Promise.all(
        ids.map((id, index) => Education.findByIdAndUpdate(id, { order: index }))
      );
      const items = await Education.find().sort({ order: 1, createdAt: -1 });
      res.json({ success: true, message: 'Education entries reordered.', data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/education/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(educationSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await Education.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Education entry not found.' });
        return;
      }
      res.json({ success: true, message: 'Education entry updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/education/:id
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await Education.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Education entry not found.' });
        return;
      }
      res.json({ success: true, message: 'Education entry deleted.', data: deleted });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
