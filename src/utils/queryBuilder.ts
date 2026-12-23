import type { Document } from 'mongodb';

export type ProductSort = 'price_asc' | 'price_desc' | 'newest' | 'best_selling';

export interface ProductQueryFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  fileType?: string;
  sort: ProductSort;
}

export const effectivePriceExpression = {
  $ifNull: ['$discountPrice', '$price']
};

const productSorts: Record<ProductSort, Document> = {
  price_asc: { effectivePrice: 1, _id: 1 },
  price_desc: { effectivePrice: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  best_selling: { totalSales: -1, createdAt: -1, _id: -1 }
};

export function buildProductQuery(
  filters: ProductQueryFilters,
  additionalMatch: Document = {}
): Document[] {
  const match: Document = { status: 'approved' };
  Object.assign(match, additionalMatch);

  if (filters.q) {
    match.$text = { $search: filters.q };
  }
  if (filters.category) {
    match.category = filters.category;
  }
  if (filters.fileType) {
    match.fileType = filters.fileType;
  }

  const effectivePriceConditions: Document[] = [];
  if (filters.minPrice !== undefined) {
    effectivePriceConditions.push({
      $gte: [effectivePriceExpression, filters.minPrice]
    });
  }
  if (filters.maxPrice !== undefined) {
    effectivePriceConditions.push({
      $lte: [effectivePriceExpression, filters.maxPrice]
    });
  }
  if (effectivePriceConditions.length > 0) {
    match.$expr = { $and: effectivePriceConditions };
  }

  const pipeline: Document[] = [
    { $match: match },
    { $addFields: { effectivePrice: effectivePriceExpression } },
    {
      $lookup: {
        from: 'reviews',
        let: { productId: '$_id' },
        pipeline: [
          { $match: { status: { $ne: 'removed' } } },
          {
            $match: {
              $expr: {
                $eq: [{ $toString: '$productId' }, { $toString: '$$productId' }]
              }
            }
          },
          {
            $group: {
              _id: null,
              avgRating: { $avg: '$rating' },
              reviewCount: { $sum: 1 }
            }
          }
        ],
        as: 'ratingStats'
      }
    },
    {
      $addFields: {
        avgRating: {
          $ifNull: [{ $arrayElemAt: ['$ratingStats.avgRating', 0] }, 0]
        },
        reviewCount: {
          $ifNull: [{ $arrayElemAt: ['$ratingStats.reviewCount', 0] }, 0]
        }
      }
    }
  ];

  if (filters.minRating !== undefined) {
    pipeline.push({ $match: { avgRating: { $gte: filters.minRating } } });
  }

  return pipeline;
}

export function buildProductSort(sort: ProductSort): Document {
  return productSorts[sort];
}
