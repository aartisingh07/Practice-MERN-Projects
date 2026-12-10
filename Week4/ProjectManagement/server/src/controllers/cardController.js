import mongoose from 'mongoose';
import { Card } from '../models/Card.js';
import { List } from '../models/List.js';
import { createHttpError } from '../middleware/rbacMiddleware.js';
import { logBoardActivity } from '../utils/activityLogger.js';

function normalizeLabels(labels) {
  if (!Array.isArray(labels)) return [];
  return labels.map((l) => String(l).trim()).filter(Boolean);
}

/**
 * POST /api/boards/:boardId/cards (Requires member+)
 */
export async function createCard(req, res, next) {
  try {
    const { listId, title, description, priority, labels, dueDate, assignee, checklist } =
      req.body ?? {};

    if (!mongoose.isValidObjectId(listId)) {
      throw createHttpError(400, 'Valid listId is required');
    }
    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'Card title is required');
    }

    const list = await List.findOne({ _id: listId, board: req.board._id });
    if (!list) {
      throw createHttpError(404, 'Target list not found on this board');
    }

    const lastCard = await Card.findOne({ list: list._id }).sort({ position: -1 });
    const nextPosition = lastCard ? lastCard.position + 1 : 0;

    const card = await Card.create({
      board: req.board._id,
      list: list._id,
      title: String(title).trim(),
      description: description ? String(description).trim() : '',
      priority: priority || 'medium',
      labels: normalizeLabels(labels),
      position: nextPosition,
      dueDate: dueDate || null,
      assignee: assignee || null,
      checklist: Array.isArray(checklist) ? checklist : [],
      createdBy: req.user._id,
    });

    const populated = await Card.findById(card._id).populate('assignee', 'name email role');
    await logBoardActivity(
      req.board._id,
      req.user,
      `added card "${card.title}" to ${list.title}`
    );

    res.status(201).json({
      success: true,
      message: 'Card created successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/boards/:boardId/cards/:cardId (Requires member+)
 */
export async function updateCard(req, res, next) {
  try {
    const { cardId } = req.params;
    if (!mongoose.isValidObjectId(cardId)) {
      throw createHttpError(400, 'Invalid card ID');
    }

    const card = await Card.findOne({ _id: cardId, board: req.board._id });
    if (!card) {
      throw createHttpError(404, 'Card not found on this board');
    }

    const updatable = ['title', 'description', 'priority', 'labels', 'dueDate', 'assignee', 'checklist'];
    for (const field of updatable) {
      if (Object.hasOwn(req.body ?? {}, field)) {
        card[field] =
          field === 'labels' ? normalizeLabels(req.body[field]) : req.body[field];
      }
    }

    await card.save();
    const populated = await Card.findById(card._id).populate('assignee', 'name email role');
    await logBoardActivity(req.board._id, req.user, `updated card "${card.title}"`);

    res.status(200).json({
      success: true,
      message: 'Card updated successfully',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/boards/:boardId/cards/:cardId/move (Requires member+)
 * Persists drag-and-drop moves across lists or reordering within a list.
 */
export async function moveCard(req, res, next) {
  try {
    const { cardId } = req.params;
    const { targetListId, newPosition } = req.body ?? {};

    if (!mongoose.isValidObjectId(cardId)) {
      throw createHttpError(400, 'Invalid card ID');
    }
    if (!mongoose.isValidObjectId(targetListId)) {
      throw createHttpError(400, 'Valid targetListId is required');
    }

    const card = await Card.findOne({ _id: cardId, board: req.board._id });
    if (!card) {
      throw createHttpError(404, 'Card not found on this board');
    }

    const targetList = await List.findOne({ _id: targetListId, board: req.board._id });
    if (!targetList) {
      throw createHttpError(404, 'Target list not found on this board');
    }

    const sourceListId = String(card.list);
    const sameList = sourceListId === String(targetList._id);

    // Re-index target list cards cleanly around the inserted card
    const targetCards = await Card.find({
      board: req.board._id,
      list: targetList._id,
      _id: { $ne: card._id },
    }).sort({ position: 1, createdAt: 1 });

    const boundedIndex = Math.max(
      0,
      Math.min(
        Number.isInteger(newPosition) ? newPosition : targetCards.length,
        targetCards.length
      )
    );

    targetCards.splice(boundedIndex, 0, card);
    card.list = targetList._id;

    await Promise.all(
      targetCards.map((item, idx) => {
        item.position = idx;
        return item.save();
      })
    );

    if (!sameList) {
      const sourceCards = await Card.find({
        board: req.board._id,
        list: sourceListId,
      }).sort({ position: 1, createdAt: 1 });

      await Promise.all(
        sourceCards.map((item, idx) => {
          item.position = idx;
          return item.save();
        })
      );

      await logBoardActivity(
        req.board._id,
        req.user,
        `moved "${card.title}" to ${targetList.title}`
      );
    }

    const updatedCards = await Card.find({ board: req.board._id })
      .populate('assignee', 'name email role')
      .sort({ position: 1, createdAt: 1 });

    res.status(200).json({
      success: true,
      message: 'Card moved successfully',
      data: updatedCards,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/boards/:boardId/cards/:cardId/comments (Requires member+)
 */
export async function addCardComment(req, res, next) {
  try {
    const { cardId } = req.params;
    const { text } = req.body ?? {};

    if (!mongoose.isValidObjectId(cardId)) {
      throw createHttpError(400, 'Invalid card ID');
    }
    if (!text || !String(text).trim()) {
      throw createHttpError(400, 'Comment text is required');
    }

    const card = await Card.findOne({ _id: cardId, board: req.board._id });
    if (!card) {
      throw createHttpError(404, 'Card not found on this board');
    }

    card.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      text: String(text).trim(),
    });
    await card.save();

    const populated = await Card.findById(card._id).populate('assignee', 'name email role');
    await logBoardActivity(req.board._id, req.user, `commented on "${card.title}"`);

    res.status(201).json({
      success: true,
      message: 'Comment added',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/boards/:boardId/cards/:cardId (Requires member+)
 */
export async function deleteCard(req, res, next) {
  try {
    const { cardId } = req.params;
    if (!mongoose.isValidObjectId(cardId)) {
      throw createHttpError(400, 'Invalid card ID');
    }

    const card = await Card.findOneAndDelete({ _id: cardId, board: req.board._id });
    if (!card) {
      throw createHttpError(404, 'Card not found on this board');
    }

    await logBoardActivity(req.board._id, req.user, `deleted card "${card.title}"`);

    res.status(200).json({
      success: true,
      message: 'Card deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}
