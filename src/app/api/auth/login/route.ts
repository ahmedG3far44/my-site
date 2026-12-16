import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { ensureDatabaseReady } from '@/config/db';
import { Admin } from '@/models/Admin';
import { loginSchema } from '@/schemas/validation';
import { handleApiError, parseAndValidate } from '@/lib/api';
import {
  setAuthCookiesAndHeaders,
  signAccessToken,
  signRefreshToken,
} from '@/utils/jwt';

// POST /api/auth/login
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, loginSchema);
    if (parsed.error) return parsed.error;

    const { email, password } = parsed.data;
    const admin = await Admin.findOne({ email: email.toLowerCase() });

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          fieldErrors: { email: 'Check your email or password' },
        },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!validPassword) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          fieldErrors: { password: 'Incorrect password' },
        },
        { status: 401 }
      );
    }

    const payload = {
      sub: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    // Keep up to 5 active sessions per admin
    admin.refreshTokens = [...admin.refreshTokens.slice(-4), refreshToken];
    await admin.save();

    const res = NextResponse.json({
      success: true,
      message: 'Signed in successfully.',
      accessToken,
      user: {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });

    setAuthCookiesAndHeaders(res, accessToken, refreshToken);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
