import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { ApiError } from '../../../utils/ApiError';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import {
  loadReviewerNames,
  loadReviewProducts,
  recalculateProductRating
} from '../../reviews/service';
import type { AdminReviewsQuery, ModerateReview } from './validation';

export async function listAdminReviews(query: AdminReviewsQuery): Promise<{
  items: Document[];
  pagination: Pagination;
}> {
  const reviews = (await getDb()).collection('reviews');
  const [documents, total] = await Promise.all([
    reviews.find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    reviews.countDocuments({})
  ]);
  const [names, products] = await Promise.all([
    loadReviewerNames(documents.map((review) => String(review.buyerId))),
    loadReviewProducts(documents.map((review) => String(review.productId)))
  ]);

  return {
    items: documents.map((review) => {
      const product = products.get(String(review.productId));
      return {
        id: String(review._id),
        productId: String(review.productId),
        rating: review.rating,
        comment: review.comment,
        reviewerName: names.get(String(review.buyerId)) ?? null,
        product: product
          ? {
              id: String(product._id),
              name: product.name,
              status: product.status ?? null
            }
          : null,
        status: review.status ?? 'active',
        moderationReason: review.moderationReason ?? null,
        createdAt: review.createdAt,
        updatedAt: review.updatedAt
      };
    }),
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function removeReview(
  reviewId: string,
  input: ModerateReview
): Promise<Document> {
  const reviews = (await getDb()).collection('reviews');
  const filter = {
    ...mongoIdFilter('_id', reviewId),
    status: { $ne: 'removed' }
  };
  const review = await reviews.findOne(filter);
  if (!review) {
    const existing = await reviews.findOne(mongoIdFilter('_id', reviewId));
    if (!existing) {
      throw new ApiError(404, 'Review not found', 'REVIEW_NOT_FOUND');
    }
    throw new ApiError(409, 'Review has already been removed', 'REVIEW_ALREADY_REMOVED');
  }

  const now = new Date();
  const result = await reviews.updateOne(filter, {
    $set: {
      status: 'removed',
      moderationReason: input.moderationReason,
      removedAt: now,
      updatedAt: now
    }
  });
  if (result.matchedCount === 0) {
    throw new ApiError(409, 'Review has already been removed', 'REVIEW_ALREADY_REMOVED');
  }

  await recalculateProductRating(String(review.productId));
  return {
    id: String(review._id),
    status: 'removed',
    moderationReason: input.moderationReason,
    updatedAt: now
  };
}
