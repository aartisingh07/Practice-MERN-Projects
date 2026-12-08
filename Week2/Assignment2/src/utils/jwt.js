import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_jwt_secret_change_in_production';
}

/**
 * Sign a JWT token for an authenticated user.
 */
export function generateToken(user) {
  const payload = {
    id: String(user._id),
    email: user.email,
    role: user.role || 'user',
  };

  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

/**
 * Verify and decode a JWT token.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}
