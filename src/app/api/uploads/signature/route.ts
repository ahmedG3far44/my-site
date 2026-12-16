import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { env } from '@/config/env';
import { authenticateRequest, handleApiError, parseJsonBody } from '@/lib/api';

// POST /api/uploads/signature — Returns Cloudinary signed params when configured
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    if (!isCloudinaryConfigured) {
      return NextResponse.json({
        success: true,
        configured: false,
        message:
          'Cloudinary server credentials not set; falling back to direct /api/uploads/media.',
      });
    }

    const body = (await parseJsonBody(req)) as { folder?: unknown } | null;
    const folder = typeof body?.folder === 'string' ? body.folder : 'terminal-portfolio';
    const timestamp = Math.round(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      env.CLOUDINARY_API_SECRET
    );

    return NextResponse.json({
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
  } catch (err) {
    return handleApiError(err);
  }
}
