import type { ErrorRequestHandler } from 'express';
import { Db, MongoClient } from 'mongodb';
import { env } from './env';

let clientPromise: Promise<MongoClient> | undefined;

export function getMongoClient(): Promise<MongoClient> {
  if (!clientPromise) {
    const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    clientPromise = client.connect().catch((error: unknown) => {
      clientPromise = undefined;
      throw error;
    });
  }

  return clientPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(env.DB_NAME);
}

export const databaseConnection: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  const isConnectionError = error instanceof Error && [
    'MongoNetworkError',
    'MongoNotConnectedError',
    'MongoServerSelectionError'
  ].includes(error.name);
  if (!isConnectionError) {
    next(error);
    return;
  }

  console.error(
    'MongoDB connection failed',
    error instanceof Error ? error.name : 'UnknownError'
  );
  res.status(503).json({ success: false, code: 'DB_UNAVAILABLE' });
};
