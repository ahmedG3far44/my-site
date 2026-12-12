import { Router, Request, Response, NextFunction } from 'express';
import { Project } from '../models/Project';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { projectSchema, reorderSchema } from '../schemas/validation';

const router = Router();

// GET /api/projects
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await Project.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// GET /api/projects/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const item = await Project.findById(req.params.id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Project not found.' });
      return;
    }
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
});

// POST /api/projects
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(projectSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const count = await Project.countDocuments();
      const created = await Project.create({
        ...req.body,
        order: req.body.order ?? count,
      });
      res.status(201).json({ success: true, message: 'Project created.', data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/projects/reorder
router.patch(
  '/reorder',
  authenticate,
  authorize('admin'),
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ids } = req.body as { ids: string[] };
      await Promise.all(
        ids.map((id, index) => Project.findByIdAndUpdate(id, { order: index }))
      );
      const items = await Project.find().sort({ order: 1, createdAt: -1 });
      res.json({ success: true, message: 'Projects reordered.', data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/projects/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(projectSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await Project.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Project not found.' });
        return;
      }
      res.json({ success: true, message: 'Project updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/projects/:id
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await Project.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Project not found.' });
        return;
      }
      res.json({ success: true, message: 'Project deleted.', data: deleted });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
