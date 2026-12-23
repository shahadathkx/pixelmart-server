import { getDb } from '../../../config/database';
import { env } from '../../../config/env';
import { getLastTwelveMonthWindow } from '../../../utils/monthlyWindow';

interface SellerStatsOrderFacet {
  totals: Array<{
    totalSales: number;
    gross: number;
    commission: number;
    net: number;
  }>;
  months: Array<{
    month: string;
    sales: number;
    gross: number;
    commission: number;
    net: number;
  }>;
  topProducts: Array<{
    productId: string;
    name: string;
    sales: number;
    gross: number;
    net: number;
  }>;
}

export async function getSellerStats(sellerId: string): Promise<{
  productCounts: Record<string, number>;
  totalSales: number;
  estimatedEarnings: number;
  averageRating: number;
  last12Months: Array<{
    month: string;
    sales: number;
    gross: number;
    commission: number;
    earnings: number;
  }>;
  topProducts: SellerStatsOrderFacet['topProducts'];
}> {
  const db = await getDb();
  const window = getLastTwelveMonthWindow();
  const [productFacet] = await db.collection('products').aggregate<{
    statuses: Array<{ _id: string; count: number }>;
    rating: Array<{ averageRating: number }>;
  }>([
    { $match: { sellerId } },
    {
      $facet: {
        statuses: [
          { $group: { _id: { $ifNull: ['$status', 'unknown'] }, count: { $sum: 1 } } }
        ],
        rating: [
          {
            $group: {
              _id: null,
              ratingTotal: {
                $sum: {
                  $multiply: [
                    { $ifNull: ['$avgRating', 0] },
                    { $ifNull: ['$reviewCount', 0] }
                  ]
                }
              },
              reviewCount: { $sum: { $ifNull: ['$reviewCount', 0] } }
            }
          },
          {
            $project: {
              _id: 0,
              averageRating: {
                $cond: [
                  { $gt: ['$reviewCount', 0] },
                  { $divide: ['$ratingTotal', '$reviewCount'] },
                  0
                ]
              }
            }
          }
        ]
      }
    }
  ]).toArray();
  const commissionRate = env.COMMISSION_RATE ?? 0.1;
  const [salesFacet] = await db.collection('orders').aggregate<SellerStatsOrderFacet>([
    { $match: { 'payment.status': 'paid' } },
    { $unwind: '$items' },
    { $match: { 'items.sellerId': sellerId } },
    {
      $addFields: {
        _gross: { $ifNull: ['$items.price', 0] },
        _commission: {
          $ifNull: ['$items.commissionAmount', { $multiply: ['$items.price', commissionRate] }]
        },
        _net: {
          $ifNull: [
            '$items.netAmount',
            { $multiply: ['$items.price', 1 - commissionRate] }
          ]
        }
      }
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalSales: { $sum: 1 },
              gross: { $sum: '$_gross' },
              commission: { $sum: '$_commission' },
              net: { $sum: '$_net' }
            }
          }
        ],
        months: [
          { $match: { createdAt: { $gte: window.start, $lt: window.end } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
              sales: { $sum: 1 },
              gross: { $sum: '$_gross' },
              commission: { $sum: '$_commission' },
              net: { $sum: '$_net' }
            }
          },
          { $project: { _id: 0, month: '$_id', sales: 1, gross: 1, commission: 1, net: 1 } },
          { $sort: { month: 1 } }
        ],
        topProducts: [
          {
            $group: {
              _id: '$items.productId',
              name: { $first: '$items.name' },
              sales: { $sum: 1 },
              gross: { $sum: '$_gross' },
              net: { $sum: '$_net' }
            }
          },
          { $sort: { sales: -1, gross: -1, _id: 1 } },
          { $limit: 5 },
          {
            $project: {
              _id: 0,
              productId: { $toString: '$_id' },
              name: 1,
              sales: 1,
              gross: 1,
              net: 1
            }
          }
        ]
      }
    }
  ]).toArray();

  const statusCounts: Record<string, number> = {
    pending: 0,
    approved: 0,
    rejected: 0,
    archived: 0
  };
  for (const status of productFacet?.statuses ?? []) {
    statusCounts[status._id] = status.count;
  }
  const monthlyRows = new Map((salesFacet?.months ?? []).map((row) => [row.month, row]));
  const last12Months = window.months.map((month) => {
    const row = monthlyRows.get(month);
    return {
      month,
      sales: row?.sales ?? 0,
      gross: row?.gross ?? 0,
      commission: row?.commission ?? 0,
      earnings: row?.net ?? 0
    };
  });
  const totals = salesFacet?.totals[0];

  return {
    productCounts: statusCounts,
    totalSales: totals?.totalSales ?? 0,
    estimatedEarnings: totals?.net ?? 0,
    averageRating: productFacet?.rating[0]?.averageRating ?? 0,
    last12Months,
    topProducts: salesFacet?.topProducts ?? []
  };
}
