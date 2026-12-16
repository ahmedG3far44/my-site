import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Admin } from '@/models/Admin';
import { handleApiError } from '@/lib/api';
import { clearAuthCookies, verifyRefreshToken } from '@/utils/jwt';

// POST /api/auth/logout
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const incomingToken = req.cookies.get('refresh_token')?.value;
    if (incomingToken) {
      try {
        const decoded = verifyRefreshToken(incomingToken);
        await Admin.findByIdAndUpdate(decoded.sub, {
          $pull: { refreshTokens: incomingToken },
        });
      } catch {
        // Ignore invalid token on logout
      }
    }

    const res = NextResponse.json({
      success: true,
      message: 'Signed out successfully.',
    });
    clearAuthCookies(res);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
