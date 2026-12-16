import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Admin } from '@/models/Admin';
import { handleApiError, parseJsonBody } from '@/lib/api';
import {
  clearAuthCookies,
  setAuthCookiesAndHeaders,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '@/utils/jwt';

// POST /api/auth/refresh
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const body = (await parseJsonBody(req)) as { refreshToken?: unknown } | null;
    const incomingToken =
      req.cookies.get('refresh_token')?.value ||
      (typeof body?.refreshToken === 'string' ? body.refreshToken : null);

    if (!incomingToken) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_REFRESH_TOKEN',
          message: 'Refresh token missing. Please sign in again.',
        },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch {
      const res = NextResponse.json(
        {
          success: false,
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Session expired. Please sign in again.',
        },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    if (decoded.type !== 'refresh') {
      const res = NextResponse.json(
        {
          success: false,
          code: 'INVALID_TOKEN_TYPE',
          message: 'Invalid refresh token.',
        },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    const admin = await Admin.findById(decoded.sub);
    if (!admin || !admin.refreshTokens.includes(incomingToken)) {
      const res = NextResponse.json(
        {
          success: false,
          code: 'REVOKED_REFRESH_TOKEN',
          message: 'Session revoked. Please sign in again.',
        },
        { status: 401 }
      );
      clearAuthCookies(res);
      return res;
    }

    const payload = {
      sub: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };

    // Rotate refresh token
    const newAccessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(payload);

    admin.refreshTokens = admin.refreshTokens
      .filter((t) => t !== incomingToken)
      .slice(-4)
      .concat(newRefreshToken);
    await admin.save();

    const res = NextResponse.json({
      success: true,
      accessToken: newAccessToken,
      user: {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });

    setAuthCookiesAndHeaders(res, newAccessToken, newRefreshToken);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
