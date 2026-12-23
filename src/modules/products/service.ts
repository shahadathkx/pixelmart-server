import type { Document } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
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

const sellerLookupStage: Document = {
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
      { $project: { name: 1, image: 1, bio: 1 } }
    ],
    as: 'sellerInfo'
  }
};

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

function toPublicProduct(document: Document, includeSeller = false): unknown {
  const { sellerInfo, ratingStats, ...product } = document;
  const seller = Array.isArray(sellerInfo) ? sellerInfo[0] : undefined;

  return stripFileKeys({
    ...product,
    id: String(document._id),
    sellerName: seller?.name ?? null,
    avgRating: document.avgRating ?? 0,
    ...(includeSeller
      ? {
          seller: seller
            ? {
                id: String(seller._id),
                name: seller.name ?? null,
                image: seller.image ?? null,
                bio: seller.bio ?? null
              }
            : null
        }
      : {})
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
          sellerLookupStage
        ],
        total: [{ $count: 'value' }]
      }
    }
  ];

  const [result] = await db.collection('products').aggregate<ProductFacet>(pipeline).toArray();
  const total = result?.total[0]?.value ?? 0;

  return {
    items: (result?.items ?? []).map((product) => toPublicProduct(product)),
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

export async function getApprovedProduct(id: string): Promise<unknown | null> {
  const db = await getDb();
  const product = await db.collection('products').aggregate<Document>([
    ...buildProductQuery(
      { sort: 'newest' },
      mongoIdFilter('_id', id)
    ),
    sellerLookupStage,
    { $limit: 1 }
  ]).next();

  return product ? toPublicProduct(product, true) : null;
}
