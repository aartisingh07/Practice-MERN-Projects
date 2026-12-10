import { User, USER_ROLES } from '../models/User.js';
import { createHttpError } from '../middleware/rbacMiddleware.js';
import { generateToken } from '../utils/jwt.js';

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 */
export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body ?? {};
    if (!name || !String(name).trim()) {
      throw createHttpError(400, 'Name is required');
    }
    if (!email || !String(email).trim()) {
      throw createHttpError(400, 'Email is required');
    }
    if (!password || String(password).length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters');
    }

    const chosenRole = role && USER_ROLES.includes(role) ? role : 'member';
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: chosenRole,
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      throw createHttpError(400, 'Email and password are required');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 */
export function getProfile(req, res) {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * GET /api/auth/users (Used by board managers/admins to invite team members)
 */
export async function listWorkspaceUsers(_req, res, next) {
  try {
    const users = await User.find({}, 'name email role createdAt').sort({ name: 1 });
    res.status(200).json({
      success: true,
      data: users.map(sanitizeUser),
    });
  } catch (error) {
    next(error);
  }
}
