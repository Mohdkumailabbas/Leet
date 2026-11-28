import { ZodError } from 'zod';

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted information.', details: error.issues }
    });
  }
  if (error?.code === 11000) {
    const message = error.keyPattern?.email
      ? 'An account with this email already exists.'
      : 'That question is already in your library.';
    return res.status(409).json({ error: { code: 'DUPLICATE', message } });
  }
  if (error?.name === 'CastError') {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'The requested ID is invalid.' } });
  }
  if (error?.name === 'ValidationError') {
    return res.status(400).json({ error: { code: 'INVALID_RECORD', message: 'Some submitted values are invalid.' } });
  }

  const status = error.statusCode || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: status >= 500 ? 'Something went wrong. Please try again.' : error.message
    }
  });
}
