import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router, Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import { DeliveryStage, IQuotation, Quotation, QuotationStatus } from '../models/Quotation';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { submitQuotationSchema, updateQuotationAdminSchema } from '../schemas/validation';
import { calculateRegionalQuotation } from '../services/pricingEngine.service';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';

const router = Router();

const MB = 1024 * 1024;
const REF_IMAGE_MAX_BYTES = 5 * MB;
const BRIEF_DOC_MAX_BYTES = 10 * MB;

const quotationImagesDir = path.join(process.cwd(), 'uploads', 'quotations', 'images');
const quotationBriefsDir = path.join(process.cwd(), 'uploads', 'quotations', 'briefs');
if (!fs.existsSync(quotationImagesDir)) {
  fs.mkdirSync(quotationImagesDir, { recursive: true });
}
if (!fs.existsSync(quotationBriefsDir)) {
  fs.mkdirSync(quotationBriefsDir, { recursive: true });
}

const ALLOWED_IMAGE_MIMES: Record<string, string[]> = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
};

const ALLOWED_BRIEF_MIMES: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};

const refImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: REF_IMAGE_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ALLOWED_IMAGE_MIMES[file.mimetype];
    if (allowedExts && (!ext || allowedExts.includes(ext))) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported image format. Please upload PNG, JPG, WebP, or GIF (max 5 MB).'));
    }
  },
});

const briefDocUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: BRIEF_DOC_MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ALLOWED_BRIEF_MIMES[file.mimetype];
    // Some browsers report application/octet-stream for .doc/.docx, so verify extension fallback too
    const validByMime = Boolean(allowedExts && (!ext || allowedExts.includes(ext)));
    const validByExtFallback =
      file.mimetype === 'application/octet-stream' && ['.pdf', '.doc', '.docx'].includes(ext);

    if (validByMime || validByExtFallback) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Unsupported document format. Please upload a PDF (.pdf) or Word (.doc, .docx) file up to 10 MB.'
        )
      );
    }
  },
});

function handleRefImageMulter(req: Request, res: Response, next: NextFunction): void {
  refImageUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Reference image exceeds the maximum size of 5 MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      code: 'UNSUPPORTED_FORMAT',
      message:
        err instanceof Error
          ? err.message
          : 'Please upload a valid PNG, JPG, WebP, or GIF image (max 5 MB).',
    });
  });
}

function handleBriefDocMulter(req: Request, res: Response, next: NextFunction): void {
  briefDocUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Brief document exceeds the maximum size of 10 MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      code: 'UNSUPPORTED_FORMAT',
      message:
        err instanceof Error
          ? err.message
          : 'Only PDF (.pdf) and Word (.doc, .docx) files up to 10 MB are allowed.',
    });
  });
}

const STAGE_DEFAULT_PROGRESS: Record<DeliveryStage, number> = {
  submitted: 10,
  under_review: 25,
  approved: 40,
  in_progress: 65,
  testing_qa: 85,
  delivered: 100,
  rejected: 0,
};

function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `QT-${year}-${suffix}`;
}

function roundForCurrency(value: number, decimals: number): number {
  const d = Math.max(0, Math.min(3, decimals));
  const factor = 10 ** d;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function computeExpectedDeliveryDate(
  startDate: Date,
  estimatedWorkingDays?: number,
  workingDaysPerWeek?: number
): Date {
  const workDays = Math.max(1, Math.ceil((Number(estimatedWorkingDays) || 5) - 1e-9));
  const daysPerWeek = Math.max(1, Math.min(7, Number(workingDaysPerWeek) || 5));
  const calendarDays = Math.max(1, Math.ceil(workDays * (7 / daysPerWeek)));
  return new Date(startDate.getTime() + calendarDays * 24 * 60 * 60 * 1000);
}

function resolveDeliveryStage(quotation: IQuotation): DeliveryStage {
  if (quotation.deliveryStage) return quotation.deliveryStage;
  if (quotation.status === 'under_review') return 'under_review';
  if (quotation.status === 'approved') return 'approved';
  if (quotation.status === 'rejected') return 'rejected';
  return 'submitted';
}

function buildPublicTrackingPayload(quotation: IQuotation) {
  const deliveryStage = resolveDeliveryStage(quotation);
  const deliveryProgressPercent =
    typeof quotation.deliveryProgressPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(quotation.deliveryProgressPercent)))
      : STAGE_DEFAULT_PROGRESS[deliveryStage];

  const conv = quotation.conversion;
  const decimals = conv.roundingRule?.decimals ?? 2;
  const discountFactor = conv.regionalDiscountApplied
    ? 1 - (conv.regionalDiscountPercent || 0) / 100
    : 1;
  const effectiveMultiplier = (conv.exchangeRate || 1) * discountFactor;

  const toClientCurrency = (usdAmount: number): number =>
    roundForCurrency((Number(usdAmount) || 0) * effectiveMultiplier, decimals);

  const displayedFinalPrice =
    typeof quotation.approvedFinalPrice === 'number'
      ? quotation.approvedFinalPrice
      : conv.finalPrice;

  const rawExpectedWorkingDays = quotation.effortEstimate?.estimatedWorkingDays ?? 0;
  const expectedWorkingDays =
    rawExpectedWorkingDays > 0 ? Math.ceil(rawExpectedWorkingDays - 1e-9) : 0;
  const expectedWeeks = quotation.effortEstimate?.estimatedWeeks ?? 0;
  const totalEstimatedHours = quotation.effortEstimate?.totalEstimatedHours ?? 0;

  const deliveryStartDate = quotation.deliveryStartDate
    ? new Date(quotation.deliveryStartDate)
    : null;
  const expectedDeliveryDate = quotation.expectedDeliveryDate
    ? new Date(quotation.expectedDeliveryDate)
    : null;

  let daysLeft: number | null = null;
  let isOverdue = false;
  let countdownLabel = 'Starts upon approval';

  if (deliveryStage === 'delivered') {
    daysLeft = 0;
    countdownLabel = 'Delivered';
  } else if (deliveryStage === 'rejected' || quotation.status === 'rejected') {
    daysLeft = null;
    countdownLabel = 'Request Closed';
  } else if (expectedDeliveryDate && !Number.isNaN(expectedDeliveryDate.getTime())) {
    const diffMs = expectedDeliveryDate.getTime() - Date.now();
    daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (daysLeft > 1) {
      countdownLabel = `${daysLeft} days left`;
    } else if (daysLeft === 1) {
      countdownLabel = '1 day left';
    } else if (daysLeft === 0) {
      countdownLabel = 'Due today';
    } else {
      isOverdue = true;
      const overdueDays = Math.abs(daysLeft);
      countdownLabel = `${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} overdue`;
    }
  } else if (expectedWorkingDays > 0) {
    countdownLabel = `Est. ${expectedWorkingDays} working ${expectedWorkingDays === 1 ? 'day' : 'days'}`;
  }

  return {
    referenceCode: quotation.referenceCode,
    clientName: quotation.clientName,
    preferredContactMethod: quotation.preferredContactMethod || 'whatsapp',
    company: quotation.company || '',
    preferredTimeline: quotation.preferredTimeline || '',
    projectNotes: quotation.projectNotes || '',
    referenceLinks: quotation.referenceLinks || [],
    referenceImages: quotation.referenceImages || [],
    briefDocument: quotation.briefDocument || null,
    status: quotation.status,
    deliveryStage,
    deliveryProgressPercent,
    clientStatusNote: quotation.clientStatusNote || '',
    countryName: quotation.countryName,
    currencyCode: quotation.currencyCode,
    currencySymbol: quotation.currencySymbol,
    decimals,
    finalPrice: displayedFinalPrice,
    priceApprovedOverride: typeof quotation.approvedFinalPrice === 'number',
    orderItems: {
      projectType: {
        id: quotation.projectType.id,
        name: quotation.projectType.name,
        estimatedHours: quotation.projectType.estimatedHours ?? 0,
        price: toClientCurrency(quotation.projectType.priceUsd),
      },
      features: (quotation.features || []).map((f) => ({
        id: f.id,
        name: f.name,
        estimatedHours: f.estimatedHours ?? 0,
        price: toClientCurrency(f.priceUsd),
      })),
      integrations: (quotation.integrations || []).map((i) => ({
        id: i.id,
        name: i.name,
        estimatedHours: i.estimatedHours ?? 0,
        price: toClientCurrency(i.priceUsd),
      })),
      complexity: {
        id: quotation.complexity.id,
        name: quotation.complexity.name,
        multiplierPercent: quotation.complexity.multiplierPercent,
        price: toClientCurrency(quotation.complexity.adjustmentUsd),
      },
      scale: {
        id: quotation.scale.id,
        name: quotation.scale.name,
        multiplierPercent: quotation.scale.multiplierPercent,
        price: toClientCurrency(quotation.scale.adjustmentUsd),
      },
      extraServices: (quotation.extraServices || []).map((e) => ({
        id: e.id,
        name: e.name,
        estimatedHours: e.estimatedHours ?? 0,
        price: toClientCurrency(e.priceUsd),
      })),
    },
    timeline: {
      submittedAt: new Date(quotation.createdAt).toISOString(),
      updatedAt: new Date(quotation.updatedAt).toISOString(),
      deliveryStartDate: deliveryStartDate ? deliveryStartDate.toISOString() : null,
      expectedDeliveryDate: expectedDeliveryDate ? expectedDeliveryDate.toISOString() : null,
      totalEstimatedHours,
      expectedDurationDays: expectedWorkingDays,
      expectedDurationWeeks: expectedWeeks,
      daysLeft,
      isOverdue,
      countdownLabel,
    },
  };
}

// POST /api/quotations/public/upload-reference-image — public upload for client reference screenshots/designs
router.post(
  '/public/upload-reference-image',
  handleRefImageMulter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({
          success: false,
          code: 'NO_FILE',
          message: 'Please select an image to upload.',
        });
        return;
      }

      if (isCloudinaryConfigured) {
        const result = await new Promise<{
          secure_url: string;
          public_id: string;
          bytes: number;
        }>((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'terminal-portfolio/quotation-references',
              resource_type: 'image',
            },
            (err, uploadResult) => {
              if (err || !uploadResult) {
                reject(err || new Error('Cloudinary upload failed'));
              } else {
                resolve({
                  secure_url: uploadResult.secure_url,
                  public_id: uploadResult.public_id,
                  bytes: uploadResult.bytes,
                });
              }
            }
          );
          stream.end(file.buffer);
        });

        res.status(201).json({
          success: true,
          message: 'Reference image uploaded.',
          data: {
            url: result.secure_url,
            fileName: file.originalname || 'reference-image',
            bytes: result.bytes,
            provider: 'cloudinary',
          },
        });
        return;
      }

      const ext =
        path.extname(file.originalname || '').toLowerCase() ||
        ALLOWED_IMAGE_MIMES[file.mimetype]?.[0] ||
        '.png';
      const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      const destination = path.join(quotationImagesDir, safeName);
      await fs.promises.writeFile(destination, file.buffer);

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      res.status(201).json({
        success: true,
        message: 'Reference image uploaded.',
        data: {
          url: `${baseUrl}/uploads/quotations/images/${safeName}`,
          fileName: file.originalname || safeName,
          bytes: file.size,
          provider: 'local',
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/quotations/public/upload-brief-doc — public upload for client project brief (.pdf, .doc, .docx)
router.post(
  '/public/upload-brief-doc',
  handleBriefDocMulter,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({
          success: false,
          code: 'NO_FILE',
          message: 'Please select a PDF or Word document to upload.',
        });
        return;
      }

      const rawExt = path.extname(file.originalname || '').toLowerCase();
      const ext = ['.pdf', '.doc', '.docx'].includes(rawExt)
        ? rawExt
        : ALLOWED_BRIEF_MIMES[file.mimetype]?.[0] || '.pdf';

      const safeBase = path
        .basename(file.originalname || 'project-brief', rawExt || ext)
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .slice(0, 48);
      const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase || 'brief'}${ext}`;
      const destination = path.join(quotationBriefsDir, safeName);
      await fs.promises.writeFile(destination, file.buffer);

      const resolvedMime =
        ext === '.pdf'
          ? 'application/pdf'
          : ext === '.doc'
            ? 'application/msword'
            : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      res.status(201).json({
        success: true,
        message: 'Project brief document uploaded.',
        data: {
          url: `${baseUrl}/uploads/quotations/briefs/${safeName}`,
          fileName: file.originalname || safeName,
          mimeType: resolvedMime,
          bytes: file.size,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/quotations/track/:referenceCode — public client lookup by Reference ID (no internal admin notes exposed)
router.get(
  '/track/:referenceCode',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const normalizedRef = String(req.params.referenceCode || '')
        .trim()
        .toUpperCase();

      if (!normalizedRef || normalizedRef.length < 4 || normalizedRef.length > 40) {
        res.status(400).json({
          success: false,
          code: 'INVALID_REFERENCE_CODE',
          message: 'Please enter a valid project reference ID (e.g. QT-2026-XXXXXX).',
        });
        return;
      }

      const quotation = await Quotation.findOne({ referenceCode: normalizedRef });
      if (!quotation) {
        res.status(404).json({
          success: false,
          code: 'QUOTATION_NOT_FOUND',
          message: `No submitted project found with reference ID "${normalizedRef}". Please double-check your code and try again.`,
        });
        return;
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        success: true,
        data: buildPublicTrackingPayload(quotation),
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/quotations — submit client quotation request (backend calculates & locks everything)
router.post(
  '/',
  validate(submitQuotationSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const {
        countryCode,
        projectTypeId,
        featureIds,
        integrationIds,
        complexityId,
        scaleId,
        extraServiceIds,
        clientName,
        clientEmail,
        clientPhone,
        preferredContactMethod,
        company,
        projectNotes,
        preferredTimeline,
        referenceLinks,
        referenceImages,
        briefDocument,
        disclaimerAcknowledged,
      } = req.body;

      // Strictly recalculate on backend — never trust any frontend price or rate
      const calc = await calculateRegionalQuotation({
        countryCode,
        projectTypeId,
        featureIds,
        integrationIds,
        complexityId,
        scaleId,
        extraServiceIds,
      });

      const created = await Quotation.create({
        referenceCode: generateReferenceCode(),
        clientName,
        clientEmail,
        clientPhone,
        preferredContactMethod: preferredContactMethod || 'whatsapp',
        company,
        projectNotes,
        preferredTimeline,
        referenceLinks: referenceLinks || [],
        referenceImages: referenceImages || [],
        briefDocument: briefDocument || null,
        countryCode: calc.country.code,
        countryName: calc.country.name,
        region: calc.country.region,
        currencyCode: calc.currency.code,
        currencySymbol: calc.currency.symbol,
        currencyFallbackToUsd: calc.currency.fallbackToUsd,
        projectType: calc.selections.projectType,
        features: calc.selections.features,
        integrations: calc.selections.integrations,
        complexity: calc.selections.complexity,
        scale: calc.selections.scale,
        extraServices: calc.selections.extraServices,
        pricingSnapshot: calc.pricingSnapshot,
        effortEstimate: calc.effortEstimate,
        usdBreakdown: calc.usdBreakdown,
        conversion: {
          exchangeRate: calc.conversion.exchangeRate,
          exchangeRateTimestamp: new Date(calc.conversion.exchangeRateTimestamp),
          exchangeRateProvider: calc.conversion.exchangeRateProvider,
          isStaleRate: calc.conversion.isStaleRate,
          staleRateWarning: calc.conversion.staleRateWarning,
          convertedPrice: calc.conversion.convertedPrice,
          regionalDiscountApplied: calc.conversion.regionalDiscountApplied,
          regionalDiscountPercent: calc.conversion.regionalDiscountPercent,
          regionalDiscountAmount: calc.conversion.regionalDiscountAmount,
          priceAfterDiscount: calc.conversion.priceAfterDiscount,
          finalPrice: calc.conversion.finalPrice,
          roundingRule: {
            decimals: calc.currency.decimals,
            roundToNearest: calc.currency.roundToNearest,
            roundingMode: calc.currency.roundingMode,
          },
        },
        disclaimerAcknowledged,
        status: 'pending',
        deliveryStage: 'submitted',
        deliveryProgressPercent: STAGE_DEFAULT_PROGRESS.submitted,
      });

      res.status(201).json({
        success: true,
        message: `Quotation request ${created.referenceCode} submitted! Your estimate is pending admin review and approval.`,
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/quotations — list all submitted quotations (admin)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const statusParam = typeof req.query.status === 'string' ? req.query.status : '';
      const validStatuses = ['pending', 'under_review', 'approved', 'rejected'];
      const filter = validStatuses.includes(statusParam) ? { status: statusParam } : {};

      const [quotations, allCounts] = await Promise.all([
        Quotation.find(filter).sort({ createdAt: -1 }),
        Quotation.aggregate<{ _id: string; count: number }>([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
      ]);

      const counts = {
        total: 0,
        pending: 0,
        under_review: 0,
        approved: 0,
        rejected: 0,
      };
      for (const row of allCounts) {
        if (row._id in counts) {
          counts[row._id as keyof typeof counts] = row.count;
        }
        counts.total += row.count;
      }

      res.json({
        success: true,
        data: quotations,
        counts,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/quotations/:id — get quotation details (admin)
router.get(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const quotation = await Quotation.findById(req.params.id);
      if (!quotation) {
        res.status(404).json({ success: false, message: 'Quotation not found.' });
        return;
      }
      res.json({ success: true, data: quotation });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/quotations/:id — review, approve, reject, update delivery tracking, or annotate quotation (admin)
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateQuotationAdminSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const existing = await Quotation.findById(req.params.id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Quotation not found.' });
        return;
      }

      const updatePayload: Record<string, unknown> = { ...req.body };

      // Parse optional ISO date strings
      if ('deliveryStartDate' in req.body) {
        updatePayload.deliveryStartDate = req.body.deliveryStartDate
          ? new Date(req.body.deliveryStartDate)
          : null;
      }
      if ('expectedDeliveryDate' in req.body) {
        updatePayload.expectedDeliveryDate = req.body.expectedDeliveryDate
          ? new Date(req.body.expectedDeliveryDate)
          : null;
      }

      const nextStatus: QuotationStatus = req.body.status || existing.status;

      // Sync deliveryStage automatically if admin updated status without explicitly setting deliveryStage
      let nextStage: DeliveryStage = req.body.deliveryStage || resolveDeliveryStage(existing);
      if (!req.body.deliveryStage && req.body.status && req.body.status !== existing.status) {
        if (req.body.status === 'pending') nextStage = 'submitted';
        else if (req.body.status === 'under_review') nextStage = 'under_review';
        else if (req.body.status === 'rejected') nextStage = 'rejected';
        else if (
          req.body.status === 'approved' &&
          ['submitted', 'under_review', 'rejected'].includes(nextStage)
        ) {
          nextStage = 'approved';
        }
        updatePayload.deliveryStage = nextStage;
      }

      // Auto-sync progress percentage if stage changed and progress was not explicitly provided
      if (
        typeof req.body.deliveryProgressPercent !== 'number' &&
        (req.body.deliveryStage || (req.body.status && req.body.status !== existing.status))
      ) {
        updatePayload.deliveryProgressPercent = STAGE_DEFAULT_PROGRESS[nextStage];
      }

      // Auto-populate start & expected delivery date when moving into active delivery for the first time
      const isActiveDeliveryStage = ['approved', 'in_progress', 'testing_qa', 'delivered'].includes(
        nextStage
      );
      if (isActiveDeliveryStage) {
        const startDate =
          (updatePayload.deliveryStartDate as Date | null | undefined) ||
          existing.deliveryStartDate ||
          new Date();

        if (!existing.deliveryStartDate && !('deliveryStartDate' in req.body)) {
          updatePayload.deliveryStartDate = startDate;
        }
        if (!existing.expectedDeliveryDate && !('expectedDeliveryDate' in req.body)) {
          updatePayload.expectedDeliveryDate = computeExpectedDeliveryDate(
            startDate,
            existing.effortEstimate?.estimatedWorkingDays,
            existing.pricingSnapshot?.workingDaysPerWeek
          );
        }
      }

      if (nextStatus !== 'pending' || req.body.deliveryStage) {
        updatePayload.reviewedAt = new Date();
        updatePayload.reviewedBy = req.user?.email || 'admin';
      }

      const updated = await Quotation.findByIdAndUpdate(
        req.params.id,
        { $set: updatePayload },
        { new: true, runValidators: true }
      );

      if (!updated) {
        res.status(404).json({ success: false, message: 'Quotation not found.' });
        return;
      }

      res.json({
        success: true,
        message: `Quotation ${updated.referenceCode} updated.`,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/quotations/:id — delete quotation (admin)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const deleted = await Quotation.findByIdAndDelete(req.params.id);
      if (!deleted) {
        res.status(404).json({ success: false, message: 'Quotation not found.' });
        return;
      }
      res.json({
        success: true,
        message: `Quotation ${deleted.referenceCode} deleted.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
