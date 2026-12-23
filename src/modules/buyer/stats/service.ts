import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';

export async function getBuyerStats(buyerId: string): Promise<{
  totalPurchases: number;
  totalSpent: number;
  downloadableCount: number;
  reviewCount: number;
  recentPurchases: Document[];
}> {
  const db = await getDb();
  const [purchaseStats] = await db.collection('orders').aggregate<{
    summary: Array<{
      totalPurchases: number;
      totalSpent: number;
      downloadableCount: number;
    }>;
    recentPurchases: Document[];
  }>([
    { $match: { buyerId, 'payment.status': 'paid' } },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalPurchases: { $sum: 1 },
              totalSpent: { $sum: '$total' },
              downloadableCount: {
                $sum: { $size: { $ifNull: ['$items', []] } }
              }
            }
          },
          { $project: { _id: 0 } }
        ],
        recentPurchases: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              orderId: { $toString: '$_id' },
              total: 1,
              currency: 1,
              createdAt: 1,
              items: {
                $map: {
                  input: { $ifNull: ['$items', []] },
                  as: 'item',
                  in: {
                    productId: '$$item.productId',
                    name: '$$item.name',
                    fileType: '$$item.fileType',
                    price: '$$item.price'
                  }
                }
              }
            }
          }
        ]
      }
    }
  ]).toArray();
  const [reviewStats] = await db.collection('reviews').aggregate<{
    reviewCount: number;
  }>([
    { $match: { buyerId, status: { $ne: 'removed' } } },
    { $count: 'reviewCount' }
  ]).toArray();
  const summary = purchaseStats?.summary[0];

  return {
    totalPurchases: summary?.totalPurchases ?? 0,
    totalSpent: summary?.totalSpent ?? 0,
    downloadableCount: summary?.downloadableCount ?? 0,
    reviewCount: reviewStats?.reviewCount ?? 0,
    recentPurchases: purchaseStats?.recentPurchases ?? []
  };
}
