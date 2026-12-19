import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { seoConfigSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PUT /api/config/seo — Update SEO meta tags, browser tab title & favicon icon
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, seoConfigSchema);
    if (parsed.error) return parsed.error;

    const updated = await SiteConfig.findOneAndUpdate(
      {},
      { $set: { seo: parsed.data } },
      { new: true, upsert: true, runValidators: true }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/projects');
    revalidatePath('/sitemap.xml');
    revalidatePath('/robots.txt');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');

    return NextResponse.json({
      success: true,
      message: 'SEO meta tags, tab title & tab icon updated.',
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
