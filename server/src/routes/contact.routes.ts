import { Router, Request, Response, NextFunction } from 'express';
import { ContactInfo, ContactMessage } from '../models/Contact';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { contactInfoSchema, contactMessageSchema } from '../schemas/validation';

const router = Router();

// GET /api/contact — public contact details
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const info = await ContactInfo.findOne();
    res.json({ success: true, data: info });
  } catch (err) {
    next(err);
  }
});

// PUT /api/contact — update contact details (admin)
router.put(
  '/',
  authenticate,
  authorize('admin'),
  validate(contactInfoSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await ContactInfo.findOneAndUpdate({}, req.body, {
        new: true,
        upsert: true,
        runValidators: true,
      });
      res.json({ success: true, message: 'Contact information updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/contact/messages — public visitor message form
router.post(
  '/messages',
  validate(contactMessageSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await ContactMessage.create(req.body);
      res.status(201).json({
        success: true,
        message: 'Message transmitted successfully! I will get back to you soon.',
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/contact/messages — admin inbox
router.get(
  '/messages',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const messages = await ContactMessage.find().sort({ createdAt: -1 });
      res.json({ success: true, data: messages });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/contact/messages/:id/read — toggle read state
router.patch(
  '/messages/:id/read',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const read = typeof req.body?.read === 'boolean' ? req.body.read : true;
      const updated = await ContactMessage.findByIdAndUpdate(
        req.params.id,
        { read },
        { new: true }
      );
      if (!updated) {
        res.status(404).json({ success: false, message: 'Message not found.' });
        return;
      }
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/contact/messages/:id
router.delete(
  '/messages/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Message not found.' });
        return;
      }
      res.json({ success: true, message: 'Message deleted.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
