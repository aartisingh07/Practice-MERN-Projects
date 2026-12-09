import mongoose from 'mongoose';
import { Task, TASK_STATUSES } from '../models/Task.js';

const ALLOWED_FIELDS = [
  'title',
  'description',
  'status',
  'priority',
  'category',
  'dueDate',
];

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

function resolveSort(sortParam) {
  if (sortParam === 'oldest') return { createdAt: 1 };
  if (sortParam === 'dueDate') return { dueDate: 1, createdAt: -1 };
  return { createdAt: -1 };
}

/**
 * GET /api/tasks
 * Supports ?status=, ?priority=, ?category=, ?search=, ?sort=.
 */
export async function getTasks(req, res, next) {
  try {
    const filter = { user: req.user._id };

    if (req.query.status && req.query.status !== 'all') {
      filter.status = String(req.query.status).toLowerCase();
    }

    if (req.query.priority && req.query.priority !== 'all') {
      filter.priority = String(req.query.priority).toLowerCase();
    }

    if (req.query.category && req.query.category !== 'all') {
      filter.category = String(req.query.category).trim();
    }

    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const tasks = await Task.find(filter).sort(resolveSort(req.query.sort));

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
    const { title, description, status, priority, category, dueDate } =
      req.body ?? {};

    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'Task title is required');
    }

    const task = await Task.create({
      user: req.user._id,
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      status: status || 'todo',
      priority: priority || 'medium',
      category: category ? String(category).trim() : 'General',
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
 * PATCH /api/tasks/:id/status
 */
export async function updateTaskStatus(req, res, next) {
  try {
    const { status } = req.body ?? {};
    if (!TASK_STATUSES.includes(status)) {
      throw createHttpError(400, 'Status must be todo, in_progress, or done');
    }

    const task = await findOwnedTask(req.params.id, req.user._id);
    task.status = status;
    await task.save();

    res.status(200).json({
      success: true,
      message: `Task moved to ${status}`,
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
