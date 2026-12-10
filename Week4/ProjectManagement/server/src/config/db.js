import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGO_URI or local fallback.
 */
export async function connectDB(uri = process.env.MONGO_URI) {
  const mongoUri = uri || 'mongodb://127.0.0.1:27017/week4_project_management';
  const connection = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${connection.connection.host}`);
  return connection;
}
