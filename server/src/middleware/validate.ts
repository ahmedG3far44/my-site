import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodSchema } from 'zod';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }

      res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'Please fix the highlighted form errors.',
        fieldErrors,
      });
      return;
    }

    req.body = result.data;
    next();
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[error]', err);

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'form';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed.',
      fieldErrors,
    });
    return;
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
    res.status(409).json({
      success: false,
      code: 'DUPLICATE_KEY',
      message: `A record with this ${field} already exists.`,
      fieldErrors: { [field]: `This ${field} is already in use.` },
    });
    return;
  }

  // Mongoose CastError (invalid ObjectId)
  if (err instanceof Error && err.name === 'CastError') {
    res.status(400).json({
      success: false,
      code: 'INVALID_ID',
      message: 'Invalid resource identifier.',
    });
    return;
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

  res.status(statusCode).json({
    success: false,
    code:
      errObj?.code ||
      (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'UPLOAD_OR_REQUEST_ERROR'),
    message,
  });
}
