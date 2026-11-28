import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createQuestion, deleteQuestion, getQuestion, importQuestions, listQuestions, listTopics, updateQuestion } from '../controllers/question.controller.js';
import { questionHistory, submitReview } from '../controllers/revision.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(listQuestions));
router.get('/topics', asyncHandler(listTopics));
router.post('/', asyncHandler(createQuestion));
router.post('/import', asyncHandler(importQuestions));
router.get('/:id/revisions', asyncHandler(questionHistory));
router.post('/:id/revisions', asyncHandler(submitReview));
router.get('/:id', asyncHandler(getQuestion));
router.patch('/:id', asyncHandler(updateQuestion));
router.delete('/:id', asyncHandler(deleteQuestion));

export default router;
