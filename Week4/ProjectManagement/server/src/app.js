import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import boardRoutes from './routes/boardRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Create and configure Express application for Project Management Dashboard.
 */
export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Week 4 Project Management Dashboard API is running',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/boards', boardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
