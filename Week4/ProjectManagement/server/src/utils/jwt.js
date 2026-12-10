import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_week4_project_mgmt_secret';
}

/**
 * Sign a JWT containing user ID, email, and workspace role.
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      role: user.role || 'member',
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
