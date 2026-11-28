import { z } from 'zod';
import mongoose from 'mongoose';
import Question from '../models/Question.js';
import RevisionHistory from '../models/RevisionHistory.js';
import { AppError } from '../utils/errors.js';
import { findOwnedQuestion } from '../services/question.service.js';
import { calculateNextInterval } from '../services/revision.service.js';

const reviewSchema = z.object({
  outcome: z.enum(['easy', 'hint', 'failed']),
  note: z.string().max(2000).optional().default('')
});

export async function dueQuestions(req, res) {
  const now = new Date();
  const items = await Question.find({ owner: req.user.id, nextReviewAt: { $lte: now } })
    .sort({ nextReviewAt: 1 }).limit(100);
  res.json({ items, total: items.length });
}

export async function upcomingQuestions(req, res) {
  const now = new Date();
  const until = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const items = await Question.find({ owner: req.user.id, nextReviewAt: { $gt: now, $lte: until } })
    .sort({ nextReviewAt: 1 }).limit(100);
  res.json({ items });
}

export async function submitReview(req, res) {
  const { outcome, note } = reviewSchema.parse(req.body);
  const question = await findOwnedQuestion(req.params.id, req.user.id);
  const intervals = req.user.preferences.intervals;
  const reviewedAt = new Date();
  const before = question.intervalDays;
  const stageBefore = question.scheduleStage;
  const { intervalAfter: after, stageAfter } = calculateNextInterval(outcome, before, stageBefore, intervals);

  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      updated = await Question.findOneAndUpdate(
        { _id: question.id, owner: req.user.id },
        {
          $set: {
            lastRevisionAt: reviewedAt,
            nextReviewAt: new Date(reviewedAt.getTime() + after * 24 * 60 * 60 * 1000),
            intervalDays: after,
            scheduleStage: stageAfter,
            status: outcome === 'easy' && stageAfter >= intervals.length - 1 ? 'mastered' : 'active'
          },
          $inc: { attempts: 1 }
        },
        { new: true, session }
      );
      if (!updated) throw new AppError('Question not found.', 404, 'NOT_FOUND');
      await RevisionHistory.create([{
        owner: req.user.id,
        question: question.id,
        outcome,
        reviewedAt,
        intervalBefore: before,
        intervalAfter: after,
        stageBefore,
        stageAfter,
        note
      }], { session });
    });
  } finally {
    await session.endSession();
  }

  res.status(201).json({ question: updated, nextReviewAt: updated.nextReviewAt });
}

export async function questionHistory(req, res) {
  await findOwnedQuestion(req.params.id, req.user.id);
  const history = await RevisionHistory.find({ question: req.params.id, owner: req.user.id })
    .sort({ reviewedAt: -1 }).limit(100);
  res.json({ history });
}

export async function recentHistory(req, res) {
  const history = await RevisionHistory.find({ owner: req.user.id })
    .sort({ reviewedAt: -1 }).limit(12).populate('question', 'title difficulty');
  res.json({ history });
}
