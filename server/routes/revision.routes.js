import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dueQuestions, recentHistory, upcomingQuestions } from '../controllers/revision.controller.js';

const router = Router();
router.use(authenticate);
router.get('/due', asyncHandler(dueQuestions));
router.get('/upcoming', asyncHandler(upcomingQuestions));
router.get('/history', asyncHandler(recentHistory));

export default router;
