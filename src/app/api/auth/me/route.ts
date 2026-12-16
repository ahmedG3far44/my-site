import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Admin } from '@/models/Admin';
import { authenticateRequest, handleApiError } from '@/lib/api';

// GET /api/auth/me
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const admin = await Admin.findById(auth.user.sub).select('-passwordHash -refreshTokens');
    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          code: 'USER_NOT_FOUND',
          message: 'Admin account not found.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
