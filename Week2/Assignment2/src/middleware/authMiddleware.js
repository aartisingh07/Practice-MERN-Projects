import { User } from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';

/**
 * Verify Bearer JWT from Authorization header and attach the user to req.user.
 */
export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      const error = new Error('Authorization token missing or malformed');
      error.statusCode = 401;
      throw error;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      const error = new Error('Authorization token is empty');
      error.statusCode = 401;
      throw error;
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (!user) {
      const error = new Error('User belonging to this token no longer exists');
      error.statusCode = 401;
      throw error;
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
 * Restrict route access to specified user roles.
 */
export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error('Forbidden: insufficient permissions');
      error.statusCode = 403;
      return next(error);
    }
    return next();
  };
}
