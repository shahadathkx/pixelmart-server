import type { Db } from 'mongodb';

export async function createIndexes(db: Db): Promise<void> {
  await db.collection('categories').createIndex(
    { slug: 1 },
    { unique: true, name: 'categories_slug_unique' }
  );
  await db.collection('products').createIndex(
    { slug: 1 },
    { unique: true, sparse: true, name: 'products_slug_unique' }
  );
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
}
