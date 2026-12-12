import { NextFunction, Request, Response } from 'express';
import { AdminRole } from '../models/Admin';
import { JwtPayload, verifyAccessToken } from '../utils/jwt';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Extracts access_token from cookies (`access_token`) or request headers
 * (`Authorization: Bearer <token>` or `x-access-token`).
 */
export function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  const headerToken = req.headers['x-access-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }

  if (req.cookies && typeof req.cookies.access_token === 'string' && req.cookies.access_token) {
    return req.cookies.access_token;
  }

  return null;
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const token = extractAccessToken(req);

  if (!token) {
    res.status(401).json({
      success: false,
      code: 'UNAUTHORIZED',
      message: 'Authentication required. Please sign in to continue.',
    });
    return;
  }

  try {
    const decoded = verifyAccessToken(token);
    if (decoded.type !== 'access') {
      res.status(401).json({
        success: false,
        code: 'INVALID_TOKEN_TYPE',
        message: 'Invalid token type provided.',
      });
      return;
    }

    req.user = decoded;
    next();
  } catch (err) {
    const isExpired = err instanceof Error && err.name === 'TokenExpiredError';
    res.status(401).json({
      success: false,
      code: isExpired ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
      message: isExpired
        ? 'Access token expired. Refreshing session...'
        : 'Invalid authentication token.',
    });
  }
}

export function authorize(...allowedRoles: AdminRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
      return;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'You do not have permission to perform this action.',
      });
      return;
    }

    next();
  };
}
