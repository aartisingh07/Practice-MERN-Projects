import { Router } from 'express';
import {
  getProfile,
  listWorkspaceUsers,
  login,
  register,
} from '../controllers/authController.js';
import { protect, requireWorkspaceRole } from '../middleware/rbacMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getProfile);
router.get(
  '/users',
  protect,
  requireWorkspaceRole('admin', 'manager'),
  listWorkspaceUsers
);

export default router;
