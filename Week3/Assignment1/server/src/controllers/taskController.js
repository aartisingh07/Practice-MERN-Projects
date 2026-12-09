import mongoose from 'mongoose';
import { Task } from '../models/Task.js';

const ALLOWED_FIELDS = ['title', 'description', 'completed', 'priority', 'dueDate'];

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findOwnedTask(taskId, userId) {
  if (!mongoose.isValidObjectId(taskId)) {
    throw createHttpError(400, 'Invalid task ID format');
  }

  const task = await Task.findById(taskId);
  if (!task) {
    throw createHttpError(404, 'Task not found');
  }

  if (String(task.user) !== String(userId)) {
    throw createHttpError(403, 'Forbidden: you do not own this task');
  }

  return task;
}

/**
 * GET /api/tasks
 */
export async function getTasks(req, res, next) {
  try {
    const filter = { user: req.user._id };

    if (req.query.completed === 'true' || req.query.completed === 'false') {
      filter.completed = req.query.completed === 'true';
    }

    if (req.query.priority && req.query.priority !== 'all') {
      filter.priority = String(req.query.priority).toLowerCase();
    }

    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const tasks = await Task.find(filter).sort({ completed: 1, createdAt: -1 });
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
 * POST /api/tasks
 */
export async function createTask(req, res, next) {
  try {
    const { title, description, priority, dueDate } = req.body ?? {};
    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'Task title is required');
    }

    const task = await Task.create({
      user: req.user._id,
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      priority: priority || 'medium',
      dueDate: dueDate || null,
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
    const task = await findOwnedTask(req.params.id, req.user._id);

    let hasUpdates = false;
    for (const field of ALLOWED_FIELDS) {
      if (Object.hasOwn(req.body ?? {}, field)) {
        task[field] = req.body[field];
        hasUpdates = true;
      }
    }

    if (!hasUpdates) {
      throw createHttpError(400, 'Provide at least one valid field to update');
    }

    await task.save();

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
export async function toggleTask(req, res, next) {
  try {
    const task = await findOwnedTask(req.params.id, req.user._id);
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
    const task = await findOwnedTask(req.params.id, req.user._id);
    await task.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
}
