import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { DeliveryStage, Quotation, QuotationStatus } from '@/models/Quotation';
import { updateQuotationAdminSchema } from '@/schemas/validation';
import {
  computeExpectedDeliveryDate,
  resolveDeliveryStage,
  STAGE_DEFAULT_PROGRESS,
} from '@/lib/quotations';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/quotations/:id — get quotation details (admin)
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const quotation = await Quotation.findById(id);
    if (!quotation) {
      return NextResponse.json(
        { success: false, message: 'Quotation not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: quotation });
  } catch (err) {
    return handleApiError(err);
  }
}

// PATCH /api/quotations/:id — review, approve, reject, update delivery tracking, or annotate quotation (admin)
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, updateQuotationAdminSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const existing = await Quotation.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Quotation not found.' },
        { status: 404 }
      );
    }

    const body = parsed.data;
    const updatePayload: Record<string, unknown> = { ...body };

    if ('deliveryStartDate' in body) {
      updatePayload.deliveryStartDate = body.deliveryStartDate
        ? new Date(body.deliveryStartDate)
        : null;
    }
    if ('expectedDeliveryDate' in body) {
      updatePayload.expectedDeliveryDate = body.expectedDeliveryDate
        ? new Date(body.expectedDeliveryDate)
        : null;
    }

    const nextStatus: QuotationStatus = body.status || existing.status;

    let nextStage: DeliveryStage = body.deliveryStage || resolveDeliveryStage(existing);
    if (!body.deliveryStage && body.status && body.status !== existing.status) {
      if (body.status === 'pending') nextStage = 'submitted';
      else if (body.status === 'under_review') nextStage = 'under_review';
      else if (body.status === 'rejected') nextStage = 'rejected';
      else if (
        body.status === 'approved' &&
        ['submitted', 'under_review', 'rejected'].includes(nextStage)
      ) {
        nextStage = 'approved';
      }
      updatePayload.deliveryStage = nextStage;
    }

    if (
      typeof body.deliveryProgressPercent !== 'number' &&
      (body.deliveryStage || (body.status && body.status !== existing.status))
    ) {
      updatePayload.deliveryProgressPercent = STAGE_DEFAULT_PROGRESS[nextStage];
    }

    const isActiveDeliveryStage = ['approved', 'in_progress', 'testing_qa', 'delivered'].includes(
      nextStage
    );
    if (isActiveDeliveryStage) {
      const startDate =
        (updatePayload.deliveryStartDate as Date | null | undefined) ||
        existing.deliveryStartDate ||
        new Date();

      if (!existing.deliveryStartDate && !('deliveryStartDate' in body)) {
        updatePayload.deliveryStartDate = startDate;
      }
      if (!existing.expectedDeliveryDate && !('expectedDeliveryDate' in body)) {
        updatePayload.expectedDeliveryDate = computeExpectedDeliveryDate(
          startDate,
          existing.effortEstimate?.estimatedWorkingDays,
          existing.pricingSnapshot?.workingDaysPerWeek
        );
      }
    }

    if (nextStatus !== 'pending' || body.deliveryStage) {
      updatePayload.reviewedAt = new Date();
      updatePayload.reviewedBy = auth.user.email || 'admin';
    }

    const updated = await Quotation.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Quotation not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Quotation ${updated.referenceCode} updated.`,
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/quotations/:id — delete quotation (admin)
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await Quotation.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Quotation not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      message: `Quotation ${deleted.referenceCode} deleted.`,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
