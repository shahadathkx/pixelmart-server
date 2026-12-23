import { ObjectId, type Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { createPagination, type Pagination } from '../../../utils/pagination';
import type { AdminOrdersQuery, AdminPaymentsQuery } from './validation';

interface AdminCommerceFacet {
  items: Document[];
  total: Array<{ value: number }>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buyerLookup(): Document {
  return {
    $lookup: {
      from: 'user',
      let: { buyerId: { $toString: '$buyerId' } },
      pipeline: [
        {
          $match: {
            $expr: {
              $or: [
                { $eq: [{ $toString: '$_id' }, '$$buyerId'] },
                { $eq: [{ $toString: '$id' }, '$$buyerId'] }
              ]
            }
          }
        },
        { $project: { email: 1, name: 1 } },
        { $limit: 1 }
      ],
      as: 'buyerInfo'
    }
  };
}

export async function listAdminOrders(query: AdminOrdersQuery): Promise<{
  items: Document[];
  pagination: Pagination;
}> {
  const pipeline: Document[] = [];
  if (query.status) {
    pipeline.push({ $match: { status: query.status } });
  }
  pipeline.push(
    buyerLookup(),
    { $unwind: { path: '$buyerInfo', preserveNullAndEmptyArrays: true } }
  );
  if (query.search) {
    const search = escapeRegex(query.search);
    const searchConditions: Document[] = [
      { 'buyerInfo.email': { $regex: search, $options: 'i' } }
    ];
    if (/^[\da-f]{24}$/i.test(query.search)) {
      searchConditions.push({ _id: new ObjectId(query.search) });
    }
    pipeline.push({ $match: { $or: searchConditions } });
  }
  pipeline.push({
    $facet: {
      items: [
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: (query.page - 1) * query.limit },
        { $limit: query.limit },
        {
          $project: {
            _id: 0,
            orderId: { $toString: '$_id' },
            buyer: {
              email: { $ifNull: ['$buyerInfo.email', null] },
              name: { $ifNull: ['$buyerInfo.name', null] }
            },
            status: 1,
            subtotal: 1,
            discount: 1,
            total: 1,
            currency: 1,
            createdAt: 1,
            payment: {
              status: '$payment.status',
              transactionId: '$payment.transactionId',
              gateway: '$payment.gateway',
              validatedAt: '$payment.validatedAt'
            },
            items: {
              $map: {
                input: { $ifNull: ['$items', []] },
                as: 'item',
                in: {
                  productId: '$$item.productId',
                  name: '$$item.name',
                  fileType: '$$item.fileType',
                  price: '$$item.price',
                  originalPrice: '$$item.originalPrice',
                  sellerId: '$$item.sellerId',
                  commissionRate: '$$item.commissionRate',
                  commissionAmount: '$$item.commissionAmount',
                  netAmount: '$$item.netAmount'
                }
              }
            }
          }
        }
      ],
      total: [{ $count: 'value' }]
    }
  });

  const [facet] = await (await getDb()).collection('orders')
    .aggregate<AdminCommerceFacet>(pipeline).toArray();
  const total = facet?.total[0]?.value ?? 0;
  return {
    items: facet?.items ?? [],
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function listAdminPayments(query: AdminPaymentsQuery): Promise<{
  items: Document[];
  pagination: Pagination;
}> {
  const pipeline: Document[] = [];
  if (query.status) {
    pipeline.push({ $match: { 'payment.status': query.status } });
  }
  if (query.search) {
    pipeline.push({
      $match: {
        'payment.transactionId': {
          $regex: escapeRegex(query.search),
          $options: 'i'
        }
      }
    });
  }
  pipeline.push(
    buyerLookup(),
    { $unwind: { path: '$buyerInfo', preserveNullAndEmptyArrays: true } },
    {
      $facet: {
        items: [
          { $sort: { createdAt: -1, _id: -1 } },
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
          {
            $project: {
              _id: 0,
              orderId: { $toString: '$_id' },
              buyer: {
                email: { $ifNull: ['$buyerInfo.email', null] },
                name: { $ifNull: ['$buyerInfo.name', null] }
              },
              amount: '$total',
              currency: 1,
              status: '$payment.status',
              transactionId: '$payment.transactionId',
              gateway: '$payment.gateway',
              validatedAt: '$payment.validatedAt',
              createdAt: 1
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  );

  const [facet] = await (await getDb()).collection('orders')
    .aggregate<AdminCommerceFacet>(pipeline).toArray();
  const total = facet?.total[0]?.value ?? 0;
  return {
    items: facet?.items ?? [],
    pagination: createPagination(total, query.page, query.limit)
  };
}
