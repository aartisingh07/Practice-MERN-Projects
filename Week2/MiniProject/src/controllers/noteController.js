import mongoose from 'mongoose';
import { Note } from '../models/Note.js';

const ALLOWED_NOTE_FIELDS = [
  'title',
  'content',
  'category',
  'tags',
  'pinned',
  'archived',
  'color',
];

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeTags(rawTags) {
  if (!Array.isArray(rawTags)) return [];
  return rawTags
    .map((tag) => String(tag).trim())
    .filter(Boolean);
}

async function findOwnedNote(noteId, userId) {
  if (!mongoose.isValidObjectId(noteId)) {
    throw createHttpError(400, 'Invalid note ID format');
  }

  const note = await Note.findById(noteId);
  if (!note) {
    throw createHttpError(404, 'Note not found');
  }

  if (String(note.user) !== String(userId)) {
    throw createHttpError(403, 'Forbidden: you do not have access to this note');
  }

  return note;
}

/**
 * GET /api/notes
 * Supports ?category=, ?pinned=true|false, ?archived=true|false, and ?search=.
 */
export async function getNotes(req, res, next) {
  try {
    const filter = { user: req.user._id };

    if (req.query.category && String(req.query.category).trim()) {
      filter.category = String(req.query.category).trim();
    }

    if (req.query.pinned === 'true' || req.query.pinned === 'false') {
      filter.pinned = req.query.pinned === 'true';
    }

    if (req.query.archived === 'true' || req.query.archived === 'false') {
      filter.archived = req.query.archived === 'true';
    }

    if (req.query.search && String(req.query.search).trim()) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const notes = await Note.find(filter).sort({ pinned: -1, updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: notes.length,
      data: notes,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/notes/:id
 */
export async function getNoteById(req, res, next) {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/notes
 */
export async function createNote(req, res, next) {
  try {
    const { title, content, category, tags, pinned, archived, color } =
      req.body ?? {};

    if (!title || !String(title).trim()) {
      throw createHttpError(400, 'Note title is required');
    }
    if (!content || !String(content).trim()) {
      throw createHttpError(400, 'Note content is required');
    }

    const note = await Note.create({
      user: req.user._id,
      title: String(title).trim(),
      content: String(content).trim(),
      category: category ? String(category).trim() : 'General',
      tags: normalizeTags(tags),
      pinned: Boolean(pinned),
      archived: Boolean(archived),
      color: color ? String(color).trim() : '#1e293b',
    });

    res.status(201).json({
      success: true,
      message: 'Note created successfully',
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT / PATCH /api/notes/:id
 */
export async function updateNote(req, res, next) {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id);

    let hasUpdates = false;
    for (const field of ALLOWED_NOTE_FIELDS) {
      if (Object.hasOwn(req.body ?? {}, field)) {
        note[field] = field === 'tags' ? normalizeTags(req.body[field]) : req.body[field];
        hasUpdates = true;
      }
    }

    if (!hasUpdates) {
      throw createHttpError(400, 'Provide at least one valid field to update');
    }

    await note.save();

    res.status(200).json({
      success: true,
      message: 'Note updated successfully',
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notes/:id/pin
 */
export async function togglePinNote(req, res, next) {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id);
    note.pinned = !note.pinned;
    await note.save();

    res.status(200).json({
      success: true,
      message: note.pinned ? 'Note pinned' : 'Note unpinned',
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notes/:id/archive
 */
export async function toggleArchiveNote(req, res, next) {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id);
    note.archived = !note.archived;
    await note.save();

    res.status(200).json({
      success: true,
      message: note.archived ? 'Note archived' : 'Note restored from archive',
      data: note,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/notes/:id
 */
export async function deleteNote(req, res, next) {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id);
    await note.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Note deleted successfully',
      data: note,
    });
  } catch (error) {
    next(error);
  }
}
