import { User } from '../models/User.js';
import { generateToken } from '../utils/jwt.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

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
    const { name, email, password } = req.body ?? {};

    if (!name || !String(name).trim()) {
      throw createHttpError(400, 'Name is required');
    }
    if (!email || !String(email).trim()) {
      throw createHttpError(400, 'Email is required');
    }
    if (!password || String(password).length < 6) {
      throw createHttpError(400, 'Password must be at least 6 characters');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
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
 * GET /api/auth/me (Protected)
 */
export function getProfile(req, res) {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * PATCH /api/auth/password (Protected)
 */
export async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body ?? {};

    if (!currentPassword || !newPassword) {
      throw createHttpError(400, 'Current password and new password are required');
    }
    if (String(newPassword).length < 6) {
      throw createHttpError(400, 'New password must be at least 6 characters');
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user || !(await user.comparePassword(String(currentPassword)))) {
      throw createHttpError(401, 'Current password is incorrect');
    }

    user.password = String(newPassword);
    await user.save();

    const token = generateToken(user);
    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      token,
    });
  } catch (error) {
    next(error);
  }
}
