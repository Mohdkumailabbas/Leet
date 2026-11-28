import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { changePassword, updatePreferences, updateProfile } from '../controllers/user.controller.js';

const router = Router();
router.use(authenticate);
router.patch('/me', asyncHandler(updateProfile));
router.patch('/me/password', asyncHandler(changePassword));
router.patch('/me/preferences', asyncHandler(updatePreferences));

export default router;
