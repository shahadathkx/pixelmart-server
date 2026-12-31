import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { getLastTwelveMonthWindow } from '../../../utils/monthlyWindow';

interface AdminStatsUsers {
  totals: Array<{
    totalUsers: number;
    sellers: number;
    buyers: number;
  }>;
  registrations: Array<{ month: string; registrations: number }>;
}

interface AdminStatsOrders {
  totals: Array<{
    totalOrders: number;
    verifiedGrossRevenue: number;
  }>;
  revenue: Array<{ month: string; revenue: number }>;
}

export async function getAdminStats(): Promise<{
  totalUsers: number;
  sellers: number;
  buyers: number;
  products: number;
  pendingApprovals: number;
  orders: number;
  grossRevenue: number;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
  registrations: Array<{ month: string; registrations: number }>;
  categoryDistribution: Document[];
}> {
  const db = await getDb();
  const window = getLastTwelveMonthWindow();
  const [userFacet] = await db.collection('user').aggregate<AdminStatsUsers>([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalUsers: { $sum: 1 },
              sellers: { $sum: { $cond: [{ $eq: ['$role', 'seller'] }, 1, 0] } },
              buyers: { $sum: { $cond: [{ $eq: ['$role', 'buyer'] }, 1, 0] } }
            }
          },
          { $project: { _id: 0 } }
        ],
        registrations: [
          { $match: { createdAt: { $gte: window.start, $lt: window.end } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
              registrations: { $sum: 1 }
            }
          },
          { $project: { _id: 0, month: '$_id', registrations: 1 } },
          { $sort: { month: 1 } }
        ]
      }
    }
  ]).toArray();
  const [productTotals] = await db.collection('products').aggregate<{
    total: number;
    pendingApprovals: number;
  }>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pendingApprovals: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        }
      }
    },
    { $project: { _id: 0 } }
  ]).toArray();
  const [orderFacet] = await db.collection('orders').aggregate<AdminStatsOrders>([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              verifiedGrossRevenue: {
                $sum: {
                  $cond: [
                    { $eq: ['$payment.status', 'paid'] },
                    { $ifNull: ['$total', 0] },
                    0
                  ]
                }
              }
            }
          },
          { $project: { _id: 0 } }
        ],
        revenue: [
          {
            $match: {
              'payment.status': 'paid',
              createdAt: { $gte: window.start, $lt: window.end }
            }
          },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
              revenue: { $sum: { $ifNull: ['$total', 0] } }
            }
          },
          { $project: { _id: 0, month: '$_id', revenue: 1 } },
          { $sort: { month: 1 } }
        ]
      }
    }
  ]).toArray();
  const categoryDistribution = await db.collection('products').aggregate<Document>([
    {
      $group: {
        _id: '$category',
        productCount: { $sum: 1 }
      }
    },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: 'slug',
        as: 'categoryInfo'
      }
    },
    { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        slug: '$_id',
        name: { $ifNull: ['$categoryInfo.name', '$_id'] },
        productCount: 1
      }
    },
    { $sort: { productCount: -1, slug: 1 } },
    { $limit: 10 }
  ]).toArray();

  const users = userFacet?.totals[0];
  const orders = orderFacet?.totals[0];
  const pendingSellerApplications = await db.collection('sellerApplications')
    .countDocuments({ status: 'pending' });
  const registrationRows = new Map(
    (userFacet?.registrations ?? []).map((row) => [row.month, row.registrations])
  );
  const revenueRows = new Map(
    (orderFacet?.revenue ?? []).map((row) => [row.month, row.revenue])
  );

  return {
    totalUsers: users?.totalUsers ?? 0,
    sellers: users?.sellers ?? 0,
    buyers: users?.buyers ?? 0,
    products: productTotals?.total ?? 0,
    pendingApprovals:
      (productTotals?.pendingApprovals ?? 0) + pendingSellerApplications,
    orders: orders?.totalOrders ?? 0,
    grossRevenue: orders?.verifiedGrossRevenue ?? 0,
    monthlyRevenue: window.months.map((month) => ({
      month,
      revenue: revenueRows.get(month) ?? 0
    })),
    registrations: window.months.map((month) => ({
      month,
      registrations: registrationRows.get(month) ?? 0
    })),
    categoryDistribution
  };
}
