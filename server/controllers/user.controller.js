import { z } from 'zod';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { AppError } from '../utils/errors.js';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80)
});

const preferencesSchema = z.object({
  intervals: z.array(z.number().int().min(1).max(365)).min(1).max(10)
    .refine((values) => values.every((value, index) => index === 0 || value > values[index - 1]), 'Intervals must be in ascending order.').optional(),
  timezone: z.string().min(1).max(80).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  remindersEnabled: z.boolean().optional(),
  reminderEmail: z.union([z.string().email().max(254), z.literal('')]).optional()
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.'),
  newPassword: z.string().min(8).max(72).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.')
});

export async function updateProfile(req, res) {
  const input = profileSchema.parse(req.body);
  req.user.name = input.name;
  await req.user.save();
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, preferences: req.user.preferences } });
}

export async function updatePreferences(req, res) {
  const input = preferencesSchema.parse(req.body);
  if (input.timezone) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: input.timezone });
    } catch {
      throw new AppError('Enter a valid IANA timezone.', 400, 'INVALID_TIMEZONE');
    }
  }
  req.user.preferences = { ...req.user.preferences, ...input };
  await req.user.save();
  res.json({ preferences: req.user.preferences });
}

export async function changePassword(req, res) {
  const input = passwordSchema.parse(req.body);
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
    throw new AppError('Current password is incorrect.', 400, 'INVALID_PASSWORD');
  }
  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  await user.save();
  res.status(204).end();
}
