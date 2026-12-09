import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Create a configured Multer middleware writing validated image files to uploadsDir.
 */
export function createImageUploader(uploadsDir) {
  const storage = multer.diskStorage({
    async destination(_req, _file, cb) {
      try {
        await fs.mkdir(uploadsDir, { recursive: true });
        cb(null, uploadsDir);
      } catch (err) {
        cb(err);
      }
    },
    filename(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase() || '.png';
      const baseName = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      cb(null, `${baseName || 'image'}-${uniqueSuffix}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter(_req, file, cb) {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        const error = new Error(
          'Only image files (JPEG, PNG, WebP, GIF, AVIF) are allowed'
        );
        error.statusCode = 400;
        return cb(error);
      }
      return cb(null, true);
    },
  });
}
