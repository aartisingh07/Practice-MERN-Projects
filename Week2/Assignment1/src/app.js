import express from 'express';
import cors from 'cors';
import taskRoutes from './routes/taskRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Create and configure the Express application without binding a port.
 */
export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'To-Do List REST API is running',
      endpoints: {
        listTasks: 'GET /api/tasks',
        getTask: 'GET /api/tasks/:id',
        createTask: 'POST /api/tasks',
        updateTask: 'PUT / PATCH /api/tasks/:id',
        toggleTask: 'PATCH /api/tasks/:id/toggle',
        deleteTask: 'DELETE /api/tasks/:id',
      },
    });
  });

  app.use('/api/tasks', taskRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
