import { z } from 'zod';
import User from '../models/User.js';
import { AppError } from '../utils/errors.js';

const profileSchema = z.object({
  totalSolved: z.number().int().min(0),
  easySolved: z.number().int().min(0),
  mediumSolved: z.number().int().min(0),
  hardSolved: z.number().int().min(0),
  acceptanceRate: z.number().min(0).max(100).optional(),
  contestRating: z.number().min(0).optional()
}).refine((value) => value.totalSolved >= value.easySolved + value.mediumSolved + value.hardSolved, {
  message: 'Total solved cannot be less than the sum of difficulty counts.'
});

export async function saveLeetCodeUsername(user, username) {
  user.leetcodeUsername = username.trim();
  await user.save();
  return user;
}

export async function importProfileStats(user, input) {
  const stats = profileSchema.parse(input);
  user.leetcodeStats = { ...stats, source: 'manual', updatedAt: new Date() };
  await user.save();
  return user;
}

export async function getProfile(userId) {
  const user = await User.findById(userId).select('leetcodeUsername leetcodeStats');
  if (!user) throw new AppError('Account no longer exists.', 404, 'NOT_FOUND');
  return {
    username: user.leetcodeUsername,
    stats: user.leetcodeStats?.totalSolved != null ? user.leetcodeStats : null,
    integrationMode: 'manual',
    limitation: 'Live profile data uses undocumented endpoints and is not enabled. Import verified values manually; unavailable data is not estimated.'
  };
}
