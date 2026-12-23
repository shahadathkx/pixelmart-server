import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import type { SellerReviewsQuery } from './validation';

export async function listSellerReviews(
  sellerId: string,
  query: SellerReviewsQuery
): Promise<{ items: Document[]; pagination: Pagination }> {
  const db = await getDb();
  const sellerProducts = await db.collection('products').find(
    { sellerId },
    { projection: { _id: 1 } }
  ).toArray();
  const productIds = sellerProducts.map((product) => String(product._id));
  const matchingProductIds = query.productId
    ? productIds.filter((id) => id === query.productId)
    : productIds;
  if (matchingProductIds.length === 0) {
    return {
      items: [],
      pagination: createPagination(0, query.page, query.limit)
    };
  }

  const filter: Document = {
    productId: { $in: matchingProductIds },
    status: { $ne: 'removed' }
  };
  if (query.rating !== undefined) {
    filter.rating = query.rating;
  }
  const reviews = db.collection('reviews');
  const [documents, total] = await Promise.all([
    reviews.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    reviews.countDocuments(filter)
  ]);
  const pageProductIds = [...new Set(documents.map((review) => String(review.productId)))];
  const productInfoFilter: Document = {
    $or: pageProductIds.map((id) => mongoIdFilter('_id', id))
  };
  const productInfo = pageProductIds.length > 0
    ? await db.collection('products').find(productInfoFilter, {
        projection: { name: 1 }
      }).toArray()
    : [];
  const productsById = new Map(
    productInfo.map((product) => [String(product._id), product])
  );
  const userIds = [...new Set(documents.map((review) => String(review.buyerId)))];
  const userFilters = userIds.map((id) => mongoIdFilter('_id', id));
  const users = userFilters.length > 0
    ? await db.collection('user').find({ $or: userFilters }, { projection: { name: 1 } }).toArray()
    : [];
  const usersById = new Map(users.map((user) => [String(user._id), user]));

  return {
    items: documents.map((review) => {
      const product = productsById.get(String(review.productId));
      const user = usersById.get(String(review.buyerId));
      return {
        id: String(review._id),
        rating: review.rating,
        comment: review.comment,
        reviewerName: user?.name ?? null,
        product: product
          ? { id: String(product._id), name: product.name }
          : null,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt
      };
    }),
    pagination: createPagination(total, query.page, query.limit)
  };
}
