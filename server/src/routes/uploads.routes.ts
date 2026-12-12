import { Router, Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { authenticate, authorize } from '../middleware/auth';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { env } from '../config/env';
import { deleteUploadedAsset } from '../utils/mediaCleanup';

const router = Router();

const uploadsDir = path.join(process.cwd(), 'uploads');
const resumesDir = path.join(uploadsDir, 'resumes');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(resumesDir)) {
  fs.mkdirSync(resumesDir, { recursive: true });
}

const MB = 1024 * 1024;
const GLOBAL_MAX_BYTES = 15 * MB;
const RESUME_MAX_BYTES = 5 * MB;

interface FormatRule {
  label: string;
  extensions: string[];
  maxMb: number;
  maxBytes: number;
  resourceType: 'image' | 'video';
}

const FORMAT_RULES_BY_MIME: Record<string, FormatRule> = {
  'video/mp4': {
    label: 'MP4 video',
    extensions: ['.mp4'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  'video/webm': {
    label: 'WebM video',
    extensions: ['.webm'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  'image/gif': {
    label: 'GIF animated image',
    extensions: ['.gif'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  'image/png': {
    label: 'PNG image',
    extensions: ['.png'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  'image/jpeg': {
    label: 'JPEG image',
    extensions: ['.jpg', '.jpeg'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
  'image/webp': {
    label: 'WebP image',
    extensions: ['.webp'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
};

const SUPPORTED_SUMMARY =
  'Supported formats: MP4 (.mp4, max 15 MB), WebM (.webm, max 15 MB), GIF (.gif, max 5 MB), PNG (.png, max 5 MB), JPEG (.jpg/.jpeg, max 3 MB), WebP (.webp, max 3 MB).';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: GLOBAL_MAX_BYTES, // Hard cap: 15 MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const rule = FORMAT_RULES_BY_MIME[file.mimetype];

    if (!rule || (ext && !rule.extensions.includes(ext))) {
      cb(
        new Error(
          `Unsupported file format "${ext || file.mimetype}". ${SUPPORTED_SUMMARY}`
        )
      );
      return;
    }

    cb(null, true);
  },
});

function handleMulterUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `File exceeds the maximum upload limit of 15 MB. ${SUPPORTED_SUMMARY}`,
        });
        return;
      }

      res.status(400).json({
        success: false,
        code: 'UPLOAD_ERROR',
        message: err.message,
      });
      return;
    }

    res.status(400).json({
      success: false,
      code: 'UNSUPPORTED_FORMAT',
      message: err instanceof Error ? err.message : `Unsupported file. ${SUPPORTED_SUMMARY}`,
    });
  });
}

// POST /api/uploads/signature — Returns Cloudinary signed params when configured
router.post(
  '/signature',
  authenticate,
  authorize('admin'),
  (req: Request, res: Response): void => {
    if (!isCloudinaryConfigured) {
      res.json({
        success: true,
        configured: false,
        message:
          'Cloudinary server credentials not set; falling back to direct /api/uploads/media.',
      });
      return;
    }

    const folder = typeof req.body?.folder === 'string' ? req.body.folder : 'terminal-portfolio';
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      env.CLOUDINARY_API_SECRET
    );

    res.json({
      success: true,
      configured: true,
      data: {
        timestamp,
        signature,
        folder,
        cloudName: env.CLOUDINARY_CLOUD_NAME,
        apiKey: env.CLOUDINARY_API_KEY,
      },
    });
  }
);

// POST /api/uploads/media — Uploads validated image/gif/video to Cloudinary (or local /uploads fallback)
router.post(
  '/media',
  authenticate,
  authorize('admin'),
  handleMulterUpload,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({
          success: false,
          code: 'NO_FILE',
          message: 'Please select a file to upload.',
        });
        return;
      }

      const rule = FORMAT_RULES_BY_MIME[file.mimetype];
      if (!rule) {
        res.status(400).json({
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message: `Unsupported file format (${file.mimetype}). ${SUPPORTED_SUMMARY}`,
        });
        return;
      }

      // Per-format file size enforcement (e.g., 3 MB for JPG/WebP, 5 MB for PNG/GIF, 15 MB for MP4/WebM)
      if (file.size > rule.maxBytes) {
        const actualMb = (file.size / MB).toFixed(2);
        res.status(400).json({
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `File is too large (${actualMb} MB). ${rule.label} (${rule.extensions.join('/')}) must be ${rule.maxMb} MB or smaller.`,
        });
        return;
      }

      const folder = typeof req.body?.folder === 'string' ? req.body.folder : 'terminal-portfolio';
      const isVideo = rule.resourceType === 'video';

      if (isCloudinaryConfigured) {
        const result = await new Promise<{
          secure_url: string;
          public_id: string;
          resource_type: string;
          bytes: number;
        }>((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder,
              resource_type: isVideo ? 'video' : 'image',
            },
            (err, uploadResult) => {
              if (err || !uploadResult) {
                reject(err || new Error('Cloudinary upload failed'));
              } else {
                resolve({
                  secure_url: uploadResult.secure_url,
                  public_id: uploadResult.public_id,
                  resource_type: uploadResult.resource_type,
                  bytes: uploadResult.bytes,
                });
              }
            }
          );
          stream.end(file.buffer);
        });

        res.status(201).json({
          success: true,
          message: 'Uploaded to Cloudinary.',
          data: {
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: result.resource_type,
            bytes: result.bytes,
            provider: 'cloudinary',
          },
        });
        return;
      }

      // Local storage fallback when Cloudinary env vars are empty
      const ext = path.extname(file.originalname).toLowerCase() || rule.extensions[0];
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      const destination = path.join(uploadsDir, safeName);
      await fs.promises.writeFile(destination, file.buffer);

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      res.status(201).json({
        success: true,
        message: 'Uploaded to local media storage.',
        data: {
          url: `${baseUrl}/uploads/${safeName}`,
          publicId: safeName,
          resourceType: isVideo ? 'video' : 'image',
          bytes: file.size,
          provider: 'local',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PDF Resume Multer Config (PDF only, max 5 MB)
const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: RESUME_MAX_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (file.mimetype === 'application/pdf' && (!ext || ext === '.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported resume format. Only PDF (.pdf) files up to 5 MB are allowed.'));
    }
  },
});

function handleResumeMulter(req: Request, res: Response, next: NextFunction): void {
  resumeUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Resume PDF exceeds the maximum allowed size of 5 MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      code: 'UNSUPPORTED_FORMAT',
      message:
        err instanceof Error
          ? err.message
          : 'Only PDF (.pdf) files up to 5 MB are allowed for resumes.',
    });
  });
}

// POST /api/uploads/resume — Uploads PDF resume (served inline so target="_blank" opens in browser)
router.post(
  '/resume',
  authenticate,
  authorize('admin'),
  handleResumeMulter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({
          success: false,
          code: 'NO_FILE',
          message: 'Please select a PDF resume file to upload.',
        });
        return;
      }

      const safeBase = path
        .basename(file.originalname || 'resume.pdf', '.pdf')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .slice(0, 40);
      const safeName = `${Date.now()}-${safeBase || 'resume'}.pdf`;
      const destination = path.join(resumesDir, safeName);
      await fs.promises.writeFile(destination, file.buffer);

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      res.status(201).json({
        success: true,
        message: 'PDF resume uploaded successfully.',
        data: {
          url: `${baseUrl}/uploads/resumes/${safeName}`,
          fileName: file.originalname || safeName,
          bytes: file.size,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/uploads/media — Deletes an uploaded image/video from Cloudinary or local /uploads
router.delete(
  '/media',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId : '';
      const url = typeof req.body?.url === 'string' ? req.body.url : '';
      const resourceType = req.body?.resourceType === 'video' ? 'video' : 'image';

      if (!publicId && !url) {
        res.status(400).json({
          success: false,
          message: 'Provide publicId or url to delete.',
        });
        return;
      }

      const deleted = await deleteUploadedAsset({ publicId, url, resourceType });
      res.json({
        success: true,
        deleted,
        message: deleted ? 'Uploaded media deleted.' : 'No matching asset found to delete.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
