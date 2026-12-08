import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNoteById,
  getNotes,
  toggleArchiveNote,
  togglePinNote,
  updateNote,
} from '../controllers/noteController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// All notes routes require valid JWT authentication
router.use(protect);

router.route('/').get(getNotes).post(createNote);
router.route('/:id').get(getNoteById).put(updateNote).patch(updateNote).delete(deleteNote);
router.patch('/:id/pin', togglePinNote);
router.patch('/:id/archive', toggleArchiveNote);

export default router;
