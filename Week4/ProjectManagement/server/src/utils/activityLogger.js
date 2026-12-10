import { Activity } from '../models/Activity.js';

/**
 * Persist an audit activity entry for a board without blocking main mutations on log failure.
 */
export async function logBoardActivity(boardId, user, action) {
  try {
    await Activity.create({
      board: boardId,
      actor: user._id,
      actorName: user.name,
      action,
    });
  } catch (err) {
    console.warn('Activity log skipped:', err.message);
  }
}
