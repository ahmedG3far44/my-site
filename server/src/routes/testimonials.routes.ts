import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import multer, { MulterError } from 'multer';
import { Testimonial } from '../models/Testimonial';
import { TestimonialInvite } from '../models/TestimonialInvite';
import { About } from '../models/About';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  reorderSchema,
  testimonialInviteCreateSchema,
  testimonialSchema,
} from '../schemas/validation';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';

const router = Router();

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const MB = 1024 * 1024;
const AVATAR_RULES: Record<string, { label: string; exts: string[]; maxMb: number; maxBytes: number }> = {
  'image/png': { label: 'PNG', exts: ['.png'], maxMb: 5, maxBytes: 5 * MB },
  'image/gif': { label: 'GIF', exts: ['.gif'], maxMb: 5, maxBytes: 5 * MB },
  'image/jpeg': { label: 'JPEG', exts: ['.jpg', '.jpeg'], maxMb: 3, maxBytes: 3 * MB },
  'image/webp': { label: 'WebP', exts: ['.webp'], maxMb: 3, maxBytes: 3 * MB },
};

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * MB },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const rule = AVATAR_RULES[file.mimetype];
    if (!rule || (ext && !rule.exts.includes(ext))) {
      cb(
        new Error(
          `Unsupported image format "${ext || file.mimetype}". Allowed: PNG/GIF (max 5 MB), JPEG/WebP (max 3 MB).`
        )
      );
      return;
    }
    cb(null, true);
  },
});

function handlePublicAvatarMulter(req: Request, res: Response, next: NextFunction): void {
  avatarUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Profile image is too large. PNG/GIF max 5 MB, JPEG/WebP max 3 MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      code: 'UNSUPPORTED_FORMAT',
      message:
        err instanceof Error
          ? err.message
          : 'Unsupported profile image format. Allowed: PNG, JPG, WebP, GIF.',
    });
  });
}

// =========================================================================
// PUBLIC INVITE & FEEDBACK SUBMISSION ROUTES (No authentication required)
// =========================================================================

// GET /api/testimonials/invite/:token — Check invite validity & get owner info
router.get(
  '/invite/:token',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const invite = await TestimonialInvite.findOne({ token: req.params.token }).lean();
      if (!invite) {
        res.status(404).json({
          success: false,
          code: 'INVALID_INVITE',
          message: 'This testimonial invitation link is invalid or has been removed.',
        });
        return;
      }

      const exhausted = invite.maxUses > 0 && invite.usedCount >= invite.maxUses;
      if (!invite.active || exhausted) {
        res.status(410).json({
          success: false,
          code: 'INVITE_EXHAUSTED',
          message: 'This testimonial link has already been used or closed.',
        });
        return;
      }

      const about = await About.findOne().lean();

      res.json({
        success: true,
        data: {
          token: invite.token,
          label: invite.label,
          ownerName: about?.fullName || 'Portfolio Owner',
          ownerTitle: about?.jobTitle || 'Software Engineer',
          ownerAvatar: about?.avatarUrl || '',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/testimonials/public/upload-avatar — Public profile image upload for clients
router.post(
  '/public/upload-avatar',
  handlePublicAvatarMulter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({
          success: false,
          code: 'NO_FILE',
          message: 'Please select a profile image to upload.',
        });
        return;
      }

      const rule = AVATAR_RULES[file.mimetype];
      if (!rule) {
        res.status(400).json({
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message: 'Allowed formats: PNG/GIF (max 5 MB), JPEG/WebP (max 3 MB).',
        });
        return;
      }

      if (file.size > rule.maxBytes) {
        const mb = (file.size / MB).toFixed(2);
        res.status(400).json({
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `Profile image is too large (${mb} MB). ${rule.label} files must be ${rule.maxMb} MB or smaller.`,
        });
        return;
      }

      if (isCloudinaryConfigured) {
        const result = await new Promise<{ secure_url: string; public_id: string }>(
          (resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { folder: 'terminal-portfolio/testimonials', resource_type: 'image' },
              (err, uploadResult) => {
                if (err || !uploadResult) {
                  reject(err || new Error('Cloudinary upload failed'));
                } else {
                  resolve({
                    secure_url: uploadResult.secure_url,
                    public_id: uploadResult.public_id,
                  });
                }
              }
            );
            stream.end(file.buffer);
          }
        );

        res.status(201).json({
          success: true,
          data: {
            url: result.secure_url,
            publicId: result.public_id,
            provider: 'cloudinary',
          },
        });
        return;
      }

      const ext = path.extname(file.originalname).toLowerCase() || rule.exts[0];
      const safeName = `avatar-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${ext}`;
      await fs.promises.writeFile(path.join(uploadsDir, safeName), file.buffer);
      const baseUrl = `${req.protocol}://${req.get('host')}`;

      res.status(201).json({
        success: true,
        data: {
          url: `${baseUrl}/uploads/${safeName}`,
          publicId: safeName,
          provider: 'local',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/testimonials/public/:token — Public testimonial submission (no auth required)
router.post(
  '/public/:token',
  validate(testimonialSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const invite = await TestimonialInvite.findOne({ token: req.params.token });
      if (!invite) {
        res.status(404).json({
          success: false,
          code: 'INVALID_INVITE',
          message: 'This invitation link is invalid or has been removed.',
        });
        return;
      }

      const exhausted = invite.maxUses > 0 && invite.usedCount >= invite.maxUses;
      if (!invite.active || exhausted) {
        res.status(410).json({
          success: false,
          code: 'INVITE_EXHAUSTED',
          message: 'This invitation link has already been used.',
        });
        return;
      }

      const count = await Testimonial.countDocuments();
      const created = await Testimonial.create({
        ...req.body,
        order: count,
        inviteToken: invite.token,
      });

      invite.usedCount += 1;
      if (invite.maxUses > 0 && invite.usedCount >= invite.maxUses) {
        invite.active = false;
      }
      await invite.save();

      res.status(201).json({
        success: true,
        message: 'Thank you! Your testimonial has been submitted successfully. You can safely close this tab now.',
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

// =========================================================================
// ADMIN INVITE LINK MANAGEMENT (Protected)
// =========================================================================

// GET /api/testimonials/invites
router.get(
  '/invites',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const invites = await TestimonialInvite.find().sort({ createdAt: -1 });
      res.json({ success: true, data: invites });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/testimonials/invites
router.post(
  '/invites',
  authenticate,
  authorize('admin'),
  validate(testimonialInviteCreateSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { label, maxUses } = req.body as { label: string; maxUses: number };
      const token = crypto.randomBytes(10).toString('hex');
      const created = await TestimonialInvite.create({
        token,
        label: label || 'Client / Manager Invite',
        maxUses: typeof maxUses === 'number' ? maxUses : 1,
        active: true,
        usedCount: 0,
      });

      res.status(201).json({
        success: true,
        message: 'Shareable testimonial link generated.',
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/testimonials/invites/:id
router.delete(
  '/invites/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await TestimonialInvite.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Invite link not found.' });
        return;
      }
      res.json({ success: true, message: 'Invite link removed.' });
    } catch (err) {
      next(err);
    }
  }
);

// =========================================================================
// STANDARD TESTIMONIALS CRUD
// =========================================================================

// GET /api/testimonials
router.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const items = await Testimonial.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/testimonials
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(testimonialSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const count = await Testimonial.countDocuments();
      const created = await Testimonial.create({
        ...req.body,
        order: req.body.order ?? count,
      });
      res.status(201).json({ success: true, message: 'Testimonial created.', data: created });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/testimonials/reorder
router.patch(
  '/reorder',
  authenticate,
  authorize('admin'),
  validate(reorderSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { ids } = req.body as { ids: string[] };
      await Promise.all(
        ids.map((id, index) => Testimonial.findByIdAndUpdate(id, { order: index }))
      );
      const items = await Testimonial.find().sort({ order: 1, createdAt: -1 });
      res.json({ success: true, message: 'Testimonials reordered.', data: items });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/testimonials/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(testimonialSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await Testimonial.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Testimonial not found.' });
        return;
      }
      res.json({ success: true, message: 'Testimonial updated.', data: updated });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/testimonials/:id
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await Testimonial.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Testimonial not found.' });
        return;
      }
      res.json({ success: true, message: 'Testimonial deleted.', data: deleted });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
