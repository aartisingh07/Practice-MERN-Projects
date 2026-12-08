import mongoose from 'mongoose';
import { Task } from '../models/Task.js';

const ALLOWED_UPDATE_FIELDS = [
  'title',
  'description',
  'completed',
  'priority',
  'dueDate',
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHttpError(status, message) {
  const error = new Error(message);
  error.statusCode = status;
  return error;
}

function validateTaskId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw buildHttpError(400, 'Invalid task ID format');
  }
}

/**
 * GET /api/tasks
 * Supports ?completed=true|false, ?priority=low|medium|high, and ?search=keyword.
 */
export async function getTasks(req, res, next) {
  try {
    const filter = {};

    if (req.query.completed === 'true' || req.query.completed === 'false') {
      filter.completed = req.query.completed === 'true';
    }

    if (req.query.priority) {
      filter.priority = String(req.query.priority).toLowerCase();
    }

    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tasks/:id
 */
export async function getTaskById(req, res, next) {
  try {
    validateTaskId(req.params.id);
    const task = await Task.findById(req.params.id);
    if (!task) {
      throw buildHttpError(404, 'Task not found');
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/tasks
 */
export async function createTask(req, res, next) {
  try {
    const { title, description, completed, priority, dueDate } = req.body ?? {};
    if (!title || !String(title).trim()) {
      throw buildHttpError(400, 'Task title is required');
    }

    const task = await Task.create({
      title,
      description,
      completed,
      priority,
      dueDate,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT / PATCH /api/tasks/:id
 */
export async function updateTask(req, res, next) {
  try {
    validateTaskId(req.params.id);

    const updates = {};
    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (Object.hasOwn(req.body ?? {}, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      throw buildHttpError(400, 'Provide at least one valid field to update');
    }

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!task) {
      throw buildHttpError(404, 'Task not found');
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/tasks/:id/toggle
 */
export async function toggleTaskCompletion(req, res, next) {
  try {
    validateTaskId(req.params.id);
    const task = await Task.findById(req.params.id);
    if (!task) {
      throw buildHttpError(404, 'Task not found');
    }

    task.completed = !task.completed;
    await task.save();

    res.status(200).json({
      success: true,
      message: `Task marked as ${task.completed ? 'completed' : 'pending'}`,
      data: task,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/tasks/:id
 */
export async function deleteTask(req, res, next) {
  try {
    validateTaskId(req.params.id);
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      throw buildHttpError(404, 'Task not found');
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}
