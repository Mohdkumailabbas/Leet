import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { importStats, profile, updateUsername } from '../controllers/leetcode.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(profile));
router.put('/', asyncHandler(updateUsername));
router.post('/import', asyncHandler(importStats));

export default router;
