import mongoose from 'mongoose';
import { Card } from '../models/Card.js';
import { List } from '../models/List.js';
import { createHttpError } from '../middleware/rbacMiddleware.js';
import { logBoardActivity } from '../utils/activityLogger.js';

/**
 * POST /api/boards/:boardId/lists (Requires manager+)
 */
export async function createList(req, res, next) {
  try {
    const { title } = req.body ?? {};
    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'List title is required');
    }

    const lastList = await List.findOne({ board: req.board._id }).sort({ position: -1 });
    const nextPosition = lastList ? lastList.position + 1 : 0;

    const list = await List.create({
      board: req.board._id,
      title: String(title).trim(),
      position: nextPosition,
    });

    await logBoardActivity(req.board._id, req.user, `added list "${list.title}"`);

    res.status(201).json({
      success: true,
      message: 'List created successfully',
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/boards/:boardId/lists/:listId (Requires manager+)
 */
export async function updateList(req, res, next) {
  try {
    const { listId } = req.params;
    if (!mongoose.isValidObjectId(listId)) {
      throw createHttpError(400, 'Invalid list ID');
    }

    const { title } = req.body ?? {};
    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'List title is required');
    }

    const list = await List.findOneAndUpdate(
      { _id: listId, board: req.board._id },
      { title: String(title).trim() },
      { new: true, runValidators: true }
    );

    if (!list) {
      throw createHttpError(404, 'List not found on this board');
    }

    await logBoardActivity(req.board._id, req.user, `renamed list to "${list.title}"`);

    res.status(200).json({
      success: true,
      message: 'List updated successfully',
      data: list,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/boards/:boardId/lists/reorder (Requires manager+)
 * Accepts { orderedListIds: string[] }.
 */
export async function reorderLists(req, res, next) {
  try {
    const { orderedListIds } = req.body ?? {};
    if (!Array.isArray(orderedListIds) || orderedListIds.length === 0) {
      throw createHttpError(400, 'orderedListIds array is required');
    }

    await Promise.all(
      orderedListIds.map((id, idx) =>
        List.updateOne({ _id: id, board: req.board._id }, { position: idx })
      )
    );

    const lists = await List.find({ board: req.board._id }).sort({ position: 1 });
    await logBoardActivity(req.board._id, req.user, `reordered board lists`);

    res.status(200).json({
      success: true,
      message: 'Lists reordered successfully',
      data: lists,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/boards/:boardId/lists/:listId (Requires manager+)
 */
export async function deleteList(req, res, next) {
  try {
    const { listId } = req.params;
    if (!mongoose.isValidObjectId(listId)) {
      throw createHttpError(400, 'Invalid list ID');
    }

    const list = await List.findOneAndDelete({ _id: listId, board: req.board._id });
    if (!list) {
      throw createHttpError(404, 'List not found on this board');
    }

    await Card.deleteMany({ list: list._id });
    await logBoardActivity(req.board._id, req.user, `deleted list "${list.title}"`);

    res.status(200).json({
      success: true,
      message: 'List and its cards deleted',
    });
  } catch (error) {
    next(error);
  }
}
