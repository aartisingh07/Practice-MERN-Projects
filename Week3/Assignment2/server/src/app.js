import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import { createImageUploader } from './middleware/uploadMiddleware.js';
import { ImageStore } from './utils/imageStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

/**
 * Create and configure Express app with Multer upload routes and static /uploads serving.
 */
export function createApp(options = {}) {
  const uploadsDir =
    options.uploadsDir || path.join(DEFAULT_ROOT, 'uploads');
  const metadataFile =
    options.metadataFile || path.join(DEFAULT_ROOT, 'data', 'images.json');

  const app = express();
  const upload = createImageUploader(uploadsDir);
  const store = new ImageStore(metadataFile);

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
    })
  );
  app.use(express.json());
  app.use('/uploads', express.static(uploadsDir));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Image Upload API is running',
    });
  });

  app.get('/api/images', async (_req, res, next) => {
    try {
      const images = await store.readAll();
      res.status(200).json({
        success: true,
        count: images.length,
        data: images,
      });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/images/upload', upload.single('image'), async (req, res, next) => {
    try {
      if (!req.file) {
        const error = new Error('Please attach an image file in the "image" field');
        error.statusCode = 400;
        throw error;
      }

      const customTitle = req.body?.title ? String(req.body.title).trim() : '';
      const record = {
        id: crypto.randomUUID(),
        title: customTitle || path.parse(req.file.originalname).name,
        originalName: req.file.originalname,
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/${req.file.filename}`,
        uploadedAt: new Date().toISOString(),
      };

      await store.add(record);

      res.status(201).json({
        success: true,
        message: 'Image uploaded successfully',
        data: record,
      });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/images/:id', async (req, res, next) => {
    try {
      const removed = await store.removeById(req.params.id);
      if (!removed) {
        const error = new Error('Image not found');
        error.statusCode = 404;
        throw error;
      }

      const filePath = path.join(uploadsDir, removed.filename);
      await fs.unlink(filePath).catch((err) => {
        if (err.code !== 'ENOENT') throw err;
      });

      res.status(200).json({
        success: true,
        message: 'Image deleted successfully',
        data: removed,
      });
    } catch (error) {
      next(error);
    }
  });

  // Centralized error handler including Multer size/field errors
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds the 5 MB limit'
          : err.message;
      return res.status(400).json({ success: false, message });
    }

    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: err.message || 'Internal Server Error',
    });
  });

  return app;
}
