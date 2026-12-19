import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ensureDatabaseReady } from '@/config/db';
import { About } from '@/models/About';
import { aboutSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/about
export async function GET() {
  try {
    await ensureDatabaseReady();
    const about = await About.findOne();
    return NextResponse.json({ success: true, data: about });
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/about
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, aboutSchema);
    if (parsed.error) return parsed.error;

    const updated = await About.findOneAndUpdate(
      {},
      {
        $set: parsed.data,
        $unset: {
          bio: '',
          headline: '',
          subheadline: '',
          status: '',
          ctaLabel: '',
          ctaSection: '',
          currentlyBuildingTitle: '',
          currentlyBuildingDesc: '',
          currentlyBuildingUrl: '',
          metrics: '',
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        strict: false,
      }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');

    return NextResponse.json({
      success: true,
      message: 'About section updated.',
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
