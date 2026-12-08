import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  toggleTaskCompletion,
  updateTask,
} from '../controllers/taskController.js';

const router = Router();

router.route('/').get(getTasks).post(createTask);
router.route('/:id').get(getTaskById).put(updateTask).patch(updateTask).delete(deleteTask);
router.patch('/:id/toggle', toggleTaskCompletion);

export default router;
