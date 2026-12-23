import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { env } from '../../../config/env';
import { createPagination, type Pagination } from '../../../utils/pagination';
import { getLastTwelveMonthWindow } from '../../../utils/monthlyWindow';
import { sellerSalesQuerySchema, type SellerSalesQuery } from './validation';

interface SellerSaleFacet {
  items: Document[];
  total: Array<{ value: number }>;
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
}

function paidSellerItemsPipeline(sellerId: string): Document[] {
  const commissionRate = env.COMMISSION_RATE ?? 0.1;
  return [
    { $match: { 'payment.status': 'paid' } },
    { $unwind: '$items' },
    { $match: { 'items.sellerId': sellerId } },
    {
      $addFields: {
        _gross: { $ifNull: ['$items.price', 0] },
        _commission: {
          $ifNull: [
            '$items.commissionAmount',
            { $round: [{ $multiply: ['$items.price', commissionRate] }, 2] }
          ]
        },
        _net: {
          $ifNull: [
            '$items.netAmount',
            { $round: [{ $multiply: ['$items.price', 1 - commissionRate] }, 2] }
          ]
        }
      }
    }
  ];
}

export async function listSellerSales(
  sellerId: string,
  query: SellerSalesQuery
): Promise<{ items: Document[]; pagination: Pagination }> {
  const [facet] = await (await getDb()).collection('orders').aggregate<SellerSaleFacet>([
    ...paidSellerItemsPipeline(sellerId),
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $facet: {
        items: [
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
          {
            $project: {
              _id: 0,
              orderId: { $toString: '$_id' },
              productId: '$items.productId',
              productName: '$items.name',
              gross: '$_gross',
              commission: '$_commission',
              net: '$_net',
              createdAt: 1
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  ]).toArray();
  const total = facet?.total[0]?.value ?? 0;
  return {
    items: facet?.items ?? [],
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function getSellerEarnings(sellerId: string): Promise<{
  totalSales: number;
  gross: number;
  commission: number;
  net: number;
  history: Array<{
    month: string;
    sales: number;
    gross: number;
    commission: number;
    net: number;
  }>;
}> {
  const window = getLastTwelveMonthWindow();
  const [facet] = await (await getDb()).collection('orders').aggregate<SellerSaleFacet>([
    ...paidSellerItemsPipeline(sellerId),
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
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$createdAt',
                  timezone: 'UTC'
                }
              },
              sales: { $sum: 1 },
              gross: { $sum: '$_gross' },
              commission: { $sum: '$_commission' },
              net: { $sum: '$_net' }
            }
          },
          {
            $project: {
              _id: 0,
              month: '$_id',
              sales: 1,
              gross: 1,
              commission: 1,
              net: 1
            }
          },
          { $sort: { month: 1 } }
        ]
      }
    }
  ]).toArray();
  const totals = facet?.totals[0];
  const monthlyRows = new Map((facet?.months ?? []).map((row) => [row.month, row]));

  return {
    totalSales: totals?.totalSales ?? 0,
    gross: totals?.gross ?? 0,
    commission: totals?.commission ?? 0,
    net: totals?.net ?? 0,
    history: window.months.map((month) => {
      const row = monthlyRows.get(month);
      return {
        month,
        sales: row?.sales ?? 0,
        gross: row?.gross ?? 0,
        commission: row?.commission ?? 0,
        net: row?.net ?? 0
      };
    })
  };
}
