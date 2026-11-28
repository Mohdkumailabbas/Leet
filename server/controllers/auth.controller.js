import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import { AppError } from '../utils/errors.js';
import { clearAuthCookie, setAuthCookie, signAuthToken } from '../utils/auth.js';

const credentialsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.')
});

const loginSchema = credentialsSchema.pick({ email: true, password: true });

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    leetcodeUsername: user.leetcodeUsername,
    preferences: user.preferences
  };
}

export async function register(req, res) {
  const input = credentialsSchema.parse(req.body);
  const email = input.email.toLowerCase();
  if (await User.exists({ email })) throw new AppError('An account with this email already exists.', 409, 'EMAIL_TAKEN');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({ name: input.name, email, passwordHash });
  setAuthCookie(res, signAuthToken(user.id));
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
  }
  setAuthCookie(res, signAuthToken(user.id));
  res.json({ user: publicUser(user) });
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function currentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}
