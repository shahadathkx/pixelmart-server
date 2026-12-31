import 'dotenv/config';
import { MongoClient } from 'mongodb';

const minimums = {
  approvedProducts: 32,
  activeCategories: 8,
  sellers: 5,
  buyers: 4,
  paidOrders: 25,
  reviews: 14
};

async function verifySeedData(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  const databaseName = process.env.DB_NAME?.trim();
  const missing = [
    !uri ? 'MONGODB_URI' : null,
    !databaseName ? 'DB_NAME' : null
  ].filter((name): name is string => name !== null);
  if (!uri || !databaseName) {
    console.error(`Missing environment variables: ${missing.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 30000 });
  try {
    await client.connect();
    const db = client.db(databaseName);
    const [approvedProducts, activeCategories, roleCounts, paidOrders, reviews, primarySeller] =
      await Promise.all([
        db.collection('products').countDocuments({ status: 'approved' }),
        db.collection('categories').countDocuments({ isActive: true }),
        db.collection('user').aggregate<{ _id: string; count: number }>([
          { $group: { _id: '$role', count: { $sum: 1 } } }
        ]).toArray(),
        db.collection('orders').countDocuments({ 'payment.status': 'paid' }),
        db.collection('reviews').countDocuments({ status: { $ne: 'removed' } }),
        db.collection('user').countDocuments({
          email: 'seller@pixelmart.com',
          role: 'seller'
        })
      ]);
    const usersByRole = roleCounts.reduce<Record<string, number>>((countsByRole, row) => {
      countsByRole[row._id || 'unknown'] = row.count;
      return countsByRole;
    }, {});
    const counts = {
      approvedProducts,
      activeCategories,
      usersByRole,
      paidOrders,
      reviews,
      primarySeller
    };

    console.info('PixelMart seed data counts:', JSON.stringify(counts, null, 2));
    const failures: string[] = [];
    if (approvedProducts < minimums.approvedProducts) {
      failures.push(`approved products: ${approvedProducts} < ${minimums.approvedProducts}`);
    }
    if (activeCategories < minimums.activeCategories) {
      failures.push(`active categories: ${activeCategories} < ${minimums.activeCategories}`);
    }
    if ((usersByRole.seller ?? 0) < minimums.sellers) {
      failures.push(`seller users: ${usersByRole.seller ?? 0} < ${minimums.sellers}`);
    }
    if ((usersByRole.buyer ?? 0) < minimums.buyers) {
      failures.push(`buyer users: ${usersByRole.buyer ?? 0} < ${minimums.buyers}`);
    }
    if (paidOrders < minimums.paidOrders) {
      failures.push(`paid orders: ${paidOrders} < ${minimums.paidOrders}`);
    }
    if (reviews < minimums.reviews) {
      failures.push(`reviews: ${reviews} < ${minimums.reviews}`);
    }
    if (primarySeller < 1) {
      failures.push('seller@pixelmart.com is missing or is not a seller');
    }

    if (failures.length > 0) {
      console.error('Seed verification failed:', failures.join('; '));
      process.exitCode = 1;
      return;
    }
    console.info('Seed verification passed');
  } finally {
    await client.close();
  }
}

verifySeedData().catch((error: unknown) => {
  console.error(
    'Seed verification failed',
    error instanceof Error ? error.name : 'UnknownError'
  );
  process.exitCode = 1;
});
