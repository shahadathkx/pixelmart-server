import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { createIndexes as createDatabaseIndexes } from './indexDefinitions';

async function createIndexes(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.DB_NAME;
  if (!uri?.trim() || !databaseName?.trim()) {
    const missing = [
      !uri?.trim() ? 'MONGODB_URI' : null,
      !databaseName?.trim() ? 'DB_NAME' : null
    ].filter((name): name is string => name !== null);
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 30000 });
  try {
    await createDatabaseIndexes(client.db(databaseName));
    console.info('MongoDB indexes created successfully');
  } finally {
    await client.close();
  }
}

createIndexes().catch((error: unknown) => {
  console.error('Failed to create MongoDB indexes', error instanceof Error ? error.name : 'UnknownError');
  process.exitCode = 1;
});
