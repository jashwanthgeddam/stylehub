import mongoose from 'mongoose';

const connectDB = async () => {
  const mode = (process.env.USE_LOCAL_DB || 'auto').toLowerCase();
  if (mode === 'true' || mode === '1') {
    return { mode: 'local' };
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    if (mode === 'auto') {
      return { mode: 'local' };
    }
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: mode === 'auto' ? 2500 : 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return { mode: 'mongo', conn };
  } catch (err) {
    if (mode === 'auto') {
      console.warn(
        `MongoDB unavailable (${err.message}). Starting STYLEHUB with built-in local catalog database.`
      );
      return { mode: 'local' };
    }
    throw err;
  }
};

export default connectDB;
