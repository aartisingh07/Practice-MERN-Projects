import mongoose from 'mongoose';
import { Board } from '../models/Board.js';
import { User } from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

export const ROLE_RANK = {
  viewer: 1,
  member: 2,
  manager: 3,
  admin: 4,
};

export function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Authenticate incoming request using Bearer JWT and populate req.user.
 */
export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw createHttpError(401, 'Authorization token missing or malformed');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw createHttpError(401, 'Authorization token is empty');
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (!user) {
      throw createHttpError(401, 'User belonging to this token no longer exists');
    }

    req.user = user;
    next();
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
    }
    next(error);
  }
}

/**
 * Resolve effective role of a user on a specific board.
 */
export function resolveBoardRole(board, user) {
  if (!board || !user) return null;
  if (user.role === 'admin') return 'admin';
  if (String(board.owner?._id ?? board.owner) === String(user._id)) {
    return 'admin';
  }
  const membership = (board.members || []).find(
    (m) => String(m.user?._id ?? m.user) === String(user._id)
  );
  return membership ? membership.role : null;
}

/**
 * Require the authenticated user's global role to be in allowedRoles.
 */
export function requireWorkspaceRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        createHttpError(
          403,
          `Forbidden: requires workspace role (${allowedRoles.join(' or ')})`
        )
      );
    }
    return next();
  };
}

/**
 * Load board from :boardId (or req.body.boardId) and enforce minimum board role.
 */
export function requireBoardRole(minRole = 'viewer', idSource = 'params') {
  return async (req, _res, next) => {
    try {
      const boardId =
        idSource === 'body' ? req.body?.boardId : req.params.boardId || req.params.id;

      if (!mongoose.isValidObjectId(boardId)) {
        throw createHttpError(400, 'Invalid board ID format');
      }

      const board = await Board.findById(boardId);
      if (!board) {
        throw createHttpError(404, 'Board not found');
      }

      const effectiveRole = resolveBoardRole(board, req.user);
      if (!effectiveRole) {
        throw createHttpError(403, 'Forbidden: you are not a member of this board');
      }

      if (ROLE_RANK[effectiveRole] < ROLE_RANK[minRole]) {
        throw createHttpError(
          403,
          `Forbidden: "${effectiveRole}" role cannot perform this action (requires ${minRole}+)`
        );
      }

      req.board = board;
      req.boardRole = effectiveRole;
      next();
    } catch (error) {
      next(error);
    }
  };
}
