import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Quotation } from '@/models/Quotation';
import { submitQuotationSchema } from '@/schemas/validation';
import { calculateRegionalQuotation } from '@/services/pricingEngine.service';
import { generateReferenceCode, STAGE_DEFAULT_PROGRESS } from '@/lib/quotations';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/quotations — list all submitted quotations (admin)
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const statusParam = req.nextUrl.searchParams.get('status') || '';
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

    return NextResponse.json({
      success: true,
      data: quotations,
      counts,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/quotations — submit client quotation request (backend calculates & locks everything)
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, submitQuotationSchema);
    if (parsed.error) return parsed.error;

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
    } = parsed.data;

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

    return NextResponse.json(
      {
        success: true,
        message: `Quotation request ${created.referenceCode} submitted! Your estimate is pending admin review and approval.`,
        data: created,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
