import { z } from 'zod';
import mongoose from 'mongoose';
import Question from '../models/Question.js';
import RevisionHistory from '../models/RevisionHistory.js';
import { AppError } from '../utils/errors.js';
import { findOwnedQuestion, questionPayload } from '../services/question.service.js';

const questionSchema = z.object({
  title: z.string().trim().min(1).max(180),
  problemId: z.string().trim().max(50).optional().default(''),
  url: z.string().trim().max(500).refine((value) => {
    if (!value) return true;
    try {
      return ['http:', 'https:'].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, 'Enter a valid HTTP or HTTPS URL.').optional().default(''),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  topics: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  firstSolvedAt: z.string().datetime().optional(),
  attempts: z.number().int().min(1).max(10000).optional(),
  timeComplexity: z.string().max(80).optional(),
  spaceComplexity: z.string().max(80).optional(),
  notes: z.string().max(10000).optional(),
  solutionReference: z.string().max(10000).optional()
});

function parseListFilters(query) {
  const schema = z.object({
    search: z.string().max(100).optional(),
    difficulty: z.enum(['Easy', 'Medium', 'Hard']).optional(),
    topic: z.string().max(40).optional(),
    status: z.enum(['due', 'upcoming', 'active', 'mastered']).optional(),
    sort: z.enum(['solved-newest', 'solved-oldest', 'due-soon', 'title']).default('due-soon'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50)
  }).parse(query);
  return schema;
}

export async function listTopics(req, res) {
  const topics = await Question.distinct('topics', { owner: req.user.id });
  res.json({ topics: topics.sort((a, b) => a.localeCompare(b)) });
}

export async function listQuestions(req, res) {
  const filters = parseListFilters(req.query);
  const now = new Date();
  const where = { owner: req.user.id };
  if (filters.difficulty) where.difficulty = filters.difficulty;
  if (filters.topic) where.topics = filters.topic;
  if (filters.search) {
    const search = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    where.$or = [
      { title: { $regex: search, $options: 'i' } },
      { problemId: { $regex: search, $options: 'i' } },
      { topics: { $regex: search, $options: 'i' } }
    ];
  }
  if (filters.status === 'due') where.nextReviewAt = { $lte: now };
  if (filters.status === 'upcoming') where.nextReviewAt = { $gt: now };
  if (filters.status === 'mastered' || filters.status === 'active') where.status = filters.status;

  const sortMap = {
    'solved-newest': { firstSolvedAt: -1 },
    'solved-oldest': { firstSolvedAt: 1 },
    'due-soon': { nextReviewAt: 1 },
    title: { title: 1 }
  };
  const [items, total] = await Promise.all([
    Question.find(where).sort(sortMap[filters.sort]).skip((filters.page - 1) * filters.limit).limit(filters.limit),
    Question.countDocuments(where)
  ]);
  res.json({ items, page: filters.page, limit: filters.limit, total });
}

export async function createQuestion(req, res) {
  const input = questionSchema.parse(req.body);
  const question = await Question.create(questionPayload(input, req.user.id, req.user.preferences.intervals));
  res.status(201).json({ question });
}

export async function getQuestion(req, res) {
  const question = await findOwnedQuestion(req.params.id, req.user.id);
  res.json({ question });
}

export async function updateQuestion(req, res) {
  const input = questionSchema.partial().parse(req.body);
  if (Object.keys(input).length === 0) throw new AppError('Provide at least one field to update.', 400, 'EMPTY_UPDATE');
  const question = await findOwnedQuestion(req.params.id, req.user.id);
  Object.assign(question, input);
  if (input.problemId !== undefined || input.url !== undefined || input.title !== undefined) {
    question.dedupeKey = questionPayload(
      { title: question.title, problemId: question.problemId, url: question.url },
      req.user.id,
      req.user.preferences.intervals
    ).dedupeKey;
  }
  await question.save();
  res.json({ question });
}

export async function deleteQuestion(req, res) {
  const question = await findOwnedQuestion(req.params.id, req.user.id);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Question.deleteOne({ _id: question.id, owner: req.user.id }, { session });
      await RevisionHistory.deleteMany({ question: question.id, owner: req.user.id }, { session });
    });
  } finally {
    await session.endSession();
  }
  res.status(204).end();
}

export async function importQuestions(req, res) {
  const input = z.object({ questions: z.array(questionSchema).min(1).max(100) }).parse(req.body);
  const created = [];
  const skipped = [];
  for (const item of input.questions) {
    const data = questionPayload(item, req.user.id, req.user.preferences.intervals);
    try {
      created.push(await Question.create(data));
    } catch (error) {
      if (error.code !== 11000) throw error;
      skipped.push({ title: item.title, reason: 'duplicate' });
    }
  }
  res.status(201).json({ created: created.length, skipped });
}
