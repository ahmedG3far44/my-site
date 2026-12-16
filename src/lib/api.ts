import { NextRequest, NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { AdminRole } from '../models/Admin';
import { JwtPayload, verifyAccessToken } from '../utils/jwt';

/**
 * Extracts access_token from cookies (`access_token`) or request headers
 * (`Authorization: Bearer <token>` or `x-access-token`).
 */
export function extractAccessToken(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const headerToken = req.headers.get('x-access-token');
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }

  const cookieToken = req.cookies.get('access_token')?.value;
  if (cookieToken) {
    return cookieToken;
  }

  return null;
}

export function authenticateRequest(
  req: NextRequest,
  allowedRoles?: AdminRole[]
): { user: JwtPayload; error?: never } | { user?: never; error: NextResponse } {
  const token = extractAccessToken(req);

  if (!token) {
    return {
      error: NextResponse.json(
        {
          success: false,
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please sign in to continue.',
        },
        { status: 401 }
      ),
    };
  }

  let decoded: JwtPayload;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    const isExpired = err instanceof Error && err.name === 'TokenExpiredError';
    return {
      error: NextResponse.json(
        {
          success: false,
          code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
          message: isExpired
            ? 'Access token expired. Refreshing session...'
            : 'Invalid authentication token.',
        },
        { status: 401 }
      ),
    };
  }

  if (decoded.type !== 'access') {
    return {
      error: NextResponse.json(
        {
          success: false,
          code: 'INVALID_TOKEN_TYPE',
          message: 'Invalid token type provided.',
        },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
    return {
      error: NextResponse.json(
        {
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action.',
        },
        { status: 403 }
      ),
    };
  }

  return { user: decoded };
}

export async function parseJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export async function parseAndValidate<TSchema extends z.ZodTypeAny>(
  req: NextRequest,
  schema: TSchema
): Promise<{ data: z.infer<TSchema>; error?: never } | { data?: never; error: NextResponse }> {
  const rawBody = await parseJsonBody(req);
  const result = schema.safeParse(rawBody);

  if (!result.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return {
      error: NextResponse.json(
        {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Please fix the highlighted form errors.',
          fieldErrors,
        },
        { status: 400 }
      ),
    };
  }

  return { data: result.data as z.infer<TSchema> };
}

export function handleApiError(err: unknown): NextResponse {
  console.error('[api-error]', err);

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      {
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  // Mongoose duplicate key error
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue || {};
    const field = Object.keys(keyValue)[0] || 'field';
    return NextResponse.json(
      {
        success: false,
        code: 'DUPLICATE_KEY',
        message: `A record with this ${field} already exists.`,
        fieldErrors: { [field]: `This ${field} is already in use.` },
      },
      { status: 409 }
    );
  }

  // Mongoose CastError (invalid ObjectId)
  if (err instanceof Error && err.name === 'CastError') {
    return NextResponse.json(
      {
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid resource identifier.',
      },
      { status: 400 }
    );
  }

  const errObj =
    typeof err === 'object' && err !== null
      ? (err as { message?: string; http_code?: number; code?: string })
      : null;

  const statusCode =
    errObj?.http_code && errObj.http_code >= 400 && errObj.http_code < 600
      ? errObj.http_code
      : 500;

  const message =
    err instanceof Error
      ? err.message
      : errObj?.message || 'An unexpected server error occurred.';

  return NextResponse.json(
    {
      success: false,
      code:
        errObj?.code ||
        (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'UPLOAD_OR_REQUEST_ERROR'),
      message,
    },
    { status: statusCode }
  );
}
