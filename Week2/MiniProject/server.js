import 'dotenv/config';
import { createApp } from './src/app.js';
import { connectDB } from './src/config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await connectDB();
    const app = createApp();

    app.listen(PORT, () => {
      console.log(`Notes API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start Notes API:', error.message);
    process.exit(1);
  }
}

startServer();
