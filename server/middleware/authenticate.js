import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { cookieName } from '../utils/auth.js';

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies[cookieName];
    if (!token) throw new AppError('Please sign in to continue.', 401, 'UNAUTHENTICATED');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) throw new AppError('Account no longer exists.', 401, 'UNAUTHENTICATED');
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    return next(new AppError('Your session is invalid or has expired.', 401, 'UNAUTHENTICATED'));
  }
}
