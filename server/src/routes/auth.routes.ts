import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema } from '../schemas/validation';
import {
  clearAuthCookies,
  setAuthCookiesAndHeaders,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';

const router = Router();

// POST /api/auth/login
router.post(
  '/login',
  validate(loginSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = req.body as { email: string; password: string };
      const admin = await Admin.findOne({ email: email.toLowerCase() });

      if (!admin) {
        res.status(401).json({
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          fieldErrors: { email: 'Check your email or password' },
        });
        return;
      }

      const validPassword = await bcrypt.compare(password, admin.passwordHash);
      if (!validPassword) {
        res.status(401).json({
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
          fieldErrors: { password: 'Incorrect password' },
        });
        return;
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

      setAuthCookiesAndHeaders(res, accessToken, refreshToken);

      res.json({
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
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const incomingToken =
      req.cookies?.refresh_token ||
      (typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : null);

    if (!incomingToken) {
      res.status(401).json({
        success: false,
        code: 'NO_REFRESH_TOKEN',
        message: 'Refresh token missing. Please sign in again.',
      });
      return;
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(incomingToken);
    } catch {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Session expired. Please sign in again.',
      });
      return;
    }

    if (decoded.type !== 'refresh') {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        code: 'INVALID_TOKEN_TYPE',
        message: 'Invalid refresh token.',
      });
      return;
    }

    const admin = await Admin.findById(decoded.sub);
    if (!admin || !admin.refreshTokens.includes(incomingToken)) {
      clearAuthCookies(res);
      res.status(401).json({
        success: false,
        code: 'REVOKED_REFRESH_TOKEN',
        message: 'Session revoked. Please sign in again.',
      });
      return;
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

    setAuthCookiesAndHeaders(res, newAccessToken, newRefreshToken);

    res.json({
      success: true,
      accessToken: newAccessToken,
      user: {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const incomingToken = req.cookies?.refresh_token;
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

    clearAuthCookies(res);
    res.json({ success: true, message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const admin = await Admin.findById(req.user?.sub).select('-passwordHash -refreshTokens');
    if (!admin) {
      res.status(404).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'Admin account not found.',
      });
      return;
    }

    res.json({
      success: true,
      user: {
        id: String(admin._id),
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
