import Question from '../models/Question.js';
import { AppError } from '../utils/errors.js';

export function getDedupeKey(input) {
  if (input.problemId?.trim()) return `id:${input.problemId.trim().toLowerCase()}`;
  if (input.url?.trim()) {
    try {
      const parsed = new URL(input.url.trim());
      return `url:${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, '').toLowerCase()}`;
    } catch {
      throw new AppError('Enter a valid problem URL.', 400, 'INVALID_URL');
    }
  }
  return `title:${input.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

export function questionPayload(input, userId, intervals) {
  const firstSolvedAt = input.firstSolvedAt ? new Date(input.firstSolvedAt) : new Date();
  const initialInterval = intervals[0] || 1;
  return {
    ...input,
    owner: userId,
    dedupeKey: getDedupeKey(input),
    firstSolvedAt,
    nextReviewAt: input.nextReviewAt
      ? new Date(input.nextReviewAt)
      : new Date(firstSolvedAt.getTime() + initialInterval * 24 * 60 * 60 * 1000),
    intervalDays: input.intervalDays || initialInterval,
    topics: [...new Set((input.topics || []).map((topic) => topic.trim()).filter(Boolean))]
  };
}

export async function findOwnedQuestion(questionId, userId) {
  const question = await Question.findOne({ _id: questionId, owner: userId });
  if (!question) throw new AppError('Question not found.', 404, 'NOT_FOUND');
  return question;
}
