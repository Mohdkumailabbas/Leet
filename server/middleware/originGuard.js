import { AppError } from '../utils/errors.js';

export function originGuard(req, _res, next) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const expected = process.env.CLIENT_ORIGIN;
    const origin = req.get('origin');
    if (expected && origin && origin !== expected) {
      return next(new AppError('Request origin is not allowed.', 403, 'ORIGIN_NOT_ALLOWED'));
    }
  }
  next();
}
