import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dashboardSummary } from '../controllers/dashboard.controller.js';
import { topicAnalytics } from '../controllers/analytics.controller.js';

const router = Router();
router.use(authenticate);
router.get('/summary', asyncHandler(dashboardSummary));
router.get('/analytics/topics', asyncHandler(topicAnalytics));

export default router;
