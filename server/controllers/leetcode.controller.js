import { z } from 'zod';
import { getProfile, importProfileStats, saveLeetCodeUsername } from '../services/leetcode.service.js';

export async function profile(req, res) {
  res.json(await getProfile(req.user.id));
}

export async function updateUsername(req, res) {
  const input = z.object({ username: z.string().trim().max(50) }).parse(req.body);
  const user = await saveLeetCodeUsername(req.user, input.username);
  res.json({ username: user.leetcodeUsername });
}

export async function importStats(req, res) {
  const user = await importProfileStats(req.user, req.body);
  res.json({ stats: user.leetcodeStats });
}
