import { Router, Request, Response, NextFunction } from 'express';
import { SkillGroup } from '../models/SkillGroup';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { reorderSchema, skillGroupSchema } from '../schemas/validation';

const router = Router();

// GET /api/skills
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await SkillGroup.find().sort({ order: 1, createdAt: 1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/skills
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(skillGroupSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const count = await SkillGroup.countDocuments();
      const created = await SkillGroup.create({
        ...req.body,
        order: req.body.order ?? count,
      });
      res.status(201).json({ success: true, message: 'Skill group created.', data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/skills/reorder
router.patch(
  '/reorder',
  authenticate,
  authorize('admin'),
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ids } = req.body as { ids: string[] };
      await Promise.all(
        ids.map((id, index) => SkillGroup.findByIdAndUpdate(id, { order: index }))
      );
      const items = await SkillGroup.find().sort({ order: 1, createdAt: 1 });
      res.json({ success: true, message: 'Skill groups reordered.', data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/skills/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(skillGroupSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await SkillGroup.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Skill group not found.' });
        return;
      }
      res.json({ success: true, message: 'Skill group updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/skills/:id
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await SkillGroup.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Skill group not found.' });
        return;
      }
      res.json({ success: true, message: 'Skill group deleted.', data: deleted });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
