import os from 'os';
import mongoose from 'mongoose';

export const getTestMongoUri = (): string =>
  process.env.MONGO_TEST_URI || process.env.DB_CONNECTION_URI || 'mongodb://127.0.0.1:27017';

// Each Jest worker gets its own database to avoid cross-worker data collisions.
export const getTestDbName = (): string =>
  `reference_reader_test_${process.env.JEST_WORKER_ID || '1'}`;

export const connectTestMongo = async (): Promise<void> => {
  // The driver loads its default `os` adapter via dynamic import(), which fails inside Jest's CJS sandbox
  await mongoose.connect(getTestMongoUri(), {
    dbName: getTestDbName(),
    runtimeAdapters: { os },
  });
};

export const disconnectTestMongo = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
