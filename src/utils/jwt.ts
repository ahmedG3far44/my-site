import jwt, { SignOptions } from 'jsonwebtoken';
import { NextResponse } from 'next/server';
import { env } from '../config/env';
import { AdminRole } from '../models/Admin';

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: AdminRole;
  type: 'access' | 'refresh';
}

export function signAccessToken(payload: Omit<JwtPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'access' }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(payload: Omit<JwtPayload, 'type'>): string {
  return jwt.sign({ ...payload, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
}

const cookieSecure = env.COOKIE_SECURE;

export function setAuthCookiesAndHeaders(
  res: NextResponse,
  accessToken: string,
  refreshToken: string
): void {
  // Set HTTP-only cookies for both access_token and refresh_token
  res.cookies.set('access_token', accessToken, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    maxAge: 15 * 60, // 15 minutes in seconds
    path: '/',
  });

  res.cookies.set('refresh_token', refreshToken, {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    path: '/',
  });

  // Also expose access_token in response headers so clients can read/attach it
  res.headers.set('Authorization', `Bearer ${accessToken}`);
  res.headers.set('x-access-token', accessToken);
}

export function clearAuthCookies(res: NextResponse): void {
  res.cookies.set('access_token', '', {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    maxAge: 0,
    path: '/',
  });
  res.cookies.set('refresh_token', '', {
    httpOnly: true,
    secure: cookieSecure,
    sameSite: cookieSecure ? 'none' : 'lax',
    maxAge: 0,
    path: '/',
  });
}
