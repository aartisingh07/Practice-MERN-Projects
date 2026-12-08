import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Create and configure the Express app for the Notes App Backend.
 */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Notes App Backend API is running',
      endpoints: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        profile: 'GET /api/auth/me (JWT)',
        listNotes: 'GET /api/notes (JWT)',
        createNote: 'POST /api/notes (JWT)',
        getNote: 'GET /api/notes/:id (JWT)',
        updateNote: 'PUT / PATCH /api/notes/:id (JWT)',
        togglePin: 'PATCH /api/notes/:id/pin (JWT)',
        toggleArchive: 'PATCH /api/notes/:id/archive (JWT)',
        deleteNote: 'DELETE /api/notes/:id (JWT)',
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/notes', noteRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
