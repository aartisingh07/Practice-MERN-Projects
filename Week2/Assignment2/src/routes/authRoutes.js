import { Router } from 'express';
import {
  getProfile,
  login,
  register,
  updatePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getProfile);
router.patch('/password', protect, updatePassword);

export default router;
