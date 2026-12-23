import type { Document } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { createPagination, type Pagination } from '../../utils/pagination';
import {
  buildProductQuery,
  buildProductSort,
  type ProductQueryFilters
} from '../../utils/queryBuilder';
import { productListQuerySchema, type ProductListQuery } from './validation';

interface ProductFacet {
  items: Document[];
  total: Array<{ value: number }>;
}

function stripFileKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripFileKeys);
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }

  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== 'fileKey')
      .map(([key, child]) => [key, stripFileKeys(child)])
  );
}

function toPublicProduct(document: Document): unknown {
  const { sellerInfo, ratingStats, ...product } = document;
  const seller = Array.isArray(sellerInfo) ? sellerInfo[0] : undefined;

  return stripFileKeys({
    ...product,
    sellerName: seller?.name ?? null,
    avgRating: document.avgRating ?? 0
  });
}

function toProductFilters(query: ProductListQuery): ProductQueryFilters {
  return {
    q: query.q,
    category: query.category,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    minRating: query.minRating,
    fileType: query.fileType,
    sort: query.sort
  };
}

export async function listProducts(query: ProductListQuery): Promise<{
  items: unknown[];
  pagination: Pagination;
}> {
  const db = await getDb();
  const pipeline: Document[] = [
    ...buildProductQuery(toProductFilters(query)),
    {
      $facet: {
        items: [
          { $sort: buildProductSort(query.sort) },
          { $skip: (query.page - 1) * query.limit },
          { $limit: query.limit },
          {
            $lookup: {
              from: 'user',
              let: { sellerId: '$sellerId' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $or: [
                        {
                          $eq: [
                            { $toString: '$_id' },
                            { $toString: '$$sellerId' }
                          ]
                        },
                        { $eq: ['$id', { $toString: '$$sellerId' }] }
                      ]
                    }
                  }
                },
                { $project: { name: 1 } }
              ],
              as: 'sellerInfo'
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  ];

  const [result] = await db.collection('products').aggregate<ProductFacet>(pipeline).toArray();
  const total = result?.total[0]?.value ?? 0;

  return {
    items: (result?.items ?? []).map(toPublicProduct),
    pagination: createPagination(total, query.page, query.limit)
  };
}

export function parseProductListQuery(query: unknown): ProductListQuery {
  const parsed = productListQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid product query', 'VALIDATION_ERROR');
  }

  return parsed.data;
}
