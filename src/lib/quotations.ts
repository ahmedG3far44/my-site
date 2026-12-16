import crypto from 'crypto';
import { DeliveryStage, IQuotation } from '@/models/Quotation';

export const STAGE_DEFAULT_PROGRESS: Record<DeliveryStage, number> = {
  submitted: 10,
  under_review: 25,
  approved: 40,
  in_progress: 65,
  testing_qa: 85,
  delivered: 100,
  rejected: 0,
};

export function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `QT-${year}-${suffix}`;
}

export function roundForCurrency(value: number, decimals: number): number {
  const d = Math.max(0, Math.min(3, decimals));
  const factor = 10 ** d;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function computeExpectedDeliveryDate(
  startDate: Date,
  estimatedWorkingDays?: number,
  workingDaysPerWeek?: number
): Date {
  const workDays = Math.max(1, Math.ceil((Number(estimatedWorkingDays) || 5) - 1e-9));
  const daysPerWeek = Math.max(1, Math.min(7, Number(workingDaysPerWeek) || 5));
  const calendarDays = Math.max(1, Math.ceil(workDays * (7 / daysPerWeek)));
  return new Date(startDate.getTime() + calendarDays * 24 * 60 * 60 * 1000);
}

export function resolveDeliveryStage(quotation: IQuotation): DeliveryStage {
  if (quotation.deliveryStage) return quotation.deliveryStage;
  if (quotation.status === 'under_review') return 'under_review';
  if (quotation.status === 'approved') return 'approved';
  if (quotation.status === 'rejected') return 'rejected';
  return 'submitted';
}

export function buildPublicTrackingPayload(quotation: IQuotation) {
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
