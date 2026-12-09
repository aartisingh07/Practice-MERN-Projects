import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_task_manager_secret_change_in_prod';
}

/**
 * Sign a JWT token for an authenticated user.
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

/**
 * Verify and decode a JWT token.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}
