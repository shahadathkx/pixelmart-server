import { getMongoClient } from '../src/config/database';
import { env } from '../src/config/env';

async function createIndexes(): Promise<void> {
  const client = await getMongoClient();

  try {
    const db = client.db(env.DB_NAME);

    await db.collection('products').createIndex({
      name: 'text',
      description: 'text',
      tags: 'text'
    });
    await db.collection('products').createIndex({ status: 1, createdAt: -1 });
    await db.collection('products').createIndex({ status: 1, category: 1, price: 1 });
    await db.collection('products').createIndex({ sellerId: 1, status: 1 });
    await db.collection('products').createIndex({ status: 1, totalSales: -1 });

    await db.collection('orders').createIndex({ buyerId: 1, createdAt: -1 });
    await db.collection('orders').createIndex({
      'items.sellerId': 1,
      'payment.status': 1
    });
    await db.collection('orders').createIndex(
      { 'payment.transactionId': 1 },
      { unique: true, sparse: true }
    );

    await db.collection('reviews').createIndex(
      { productId: 1, buyerId: 1 },
      { unique: true }
    );
    await db.collection('sellerApplications').createIndex({ userId: 1, status: 1 });
    await db.collection('sellerApplications').createIndex(
      { userId: 1 },
      {
        unique: true,
        partialFilterExpression: { status: 'pending' },
        name: 'sellerApplications_one_open_per_user'
      }
    );
    await db.collection('aiRateLimits').createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'aiRateLimits_expiration' }
    );
    await db.collection('apiRateLimits').createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'apiRateLimits_expiration' }
    );

    console.info('MongoDB indexes created successfully');
  } finally {
    await client.close();
  }
}

createIndexes().catch((error: unknown) => {
  console.error('Failed to create MongoDB indexes', error);
  process.exitCode = 1;
});
