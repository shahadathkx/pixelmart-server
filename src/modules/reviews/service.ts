import { MongoServerError, ObjectId, type Document } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../utils/pagination';
import type { CreateReview, UpdateReview } from './validation';

interface ReviewUser extends Document {
  name?: string | null;
}

function idsForQuery(ids: string[]): (string | ObjectId)[] {
  const result = new Map<string, string | ObjectId>();
  for (const id of ids) {
    result.set(id, id);
    if (/^[\da-f]{24}$/i.test(id)) {
      result.set(`${id}:objectId`, new ObjectId(id));
    }
  }
  return [...result.values()];
}

function serializeReview(review: Document, reviewerName: string | null): Document {
  return {
    id: String(review._id),
    productId: String(review.productId),
    rating: review.rating,
    comment: review.comment,
    reviewerName,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt
  };
}

export async function loadReviewerNames(
  reviewerIds: string[]
): Promise<Map<string, string | null>> {
  const ids = [...new Set(reviewerIds)];
  if (ids.length === 0) {
    return new Map();
  }

  const userFilter: Document = {
    _id: { $in: idsForQuery(ids) }
  };
  const users = await (await getDb()).collection<ReviewUser>('user').find(
    userFilter,
    { projection: { name: 1 } }
  ).toArray();
  return new Map(users.map((user) => [String(user._id), user.name ?? null]));
}

export async function loadReviewProducts(
  productIds: string[]
): Promise<Map<string, Document>> {
  const ids = [...new Set(productIds)];
  if (ids.length === 0) {
    return new Map();
  }
  const productFilter: Document = {
    $or: ids.map((id) => mongoIdFilter('_id', id))
  };
  const products = await (await getDb()).collection('products').find(
    productFilter,
    { projection: { name: 1, previews: 1, status: 1 } }
  ).toArray();
  return new Map(products.map((product) => [String(product._id), product]));
}

async function requireProductForReview(productId: string): Promise<Document> {
  const product = await (await getDb()).collection('products').findOne(
    mongoIdFilter('_id', productId),
    { projection: { sellerId: 1 } }
  );
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }
  return product;
}

async function requirePaidPurchase(buyerId: string, productId: string): Promise<void> {
  const order = await (await getDb()).collection('orders').findOne({
    buyerId,
    'payment.status': 'paid',
    'items.productId': productId
  }, { projection: { _id: 1 } });
  if (!order) {
    throw new ApiError(403, 'A paid order for this product is required', 'PAID_ORDER_REQUIRED');
  }
}

export async function recalculateProductRating(productId: string): Promise<void> {
  const db = await getDb();
  const [rating] = await db.collection('reviews').aggregate<{
    avgRating: number;
    reviewCount: number;
  }>([
    { $match: { productId, status: { $ne: 'removed' } } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]).toArray();

  await db.collection('products').updateOne(mongoIdFilter('_id', productId), {
    $set: {
      avgRating: rating ? Math.round(rating.avgRating * 100) / 100 : 0,
      reviewCount: rating?.reviewCount ?? 0,
      updatedAt: new Date()
    }
  });
}

export async function createReview(
  buyerId: string,
  input: CreateReview
): Promise<Document> {
  const db = await getDb();
  const product = await requireProductForReview(input.productId);
  const productId = String(product._id);
  if (String(product.sellerId) === buyerId) {
    throw new ApiError(403, 'Sellers cannot review their own products', 'OWN_PRODUCT');
  }
  await requirePaidPurchase(buyerId, productId);

  const reviews = db.collection('reviews');
  const existing = await reviews.findOne({ productId, buyerId });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product', 'REVIEW_EXISTS');
  }

  const now = new Date();
  const review = {
    productId,
    buyerId,
    rating: input.rating,
    comment: input.comment,
    status: 'active',
    createdAt: now,
    updatedAt: now
  };
  let insertedId: ObjectId;
  try {
    const result = await reviews.insertOne(review);
    insertedId = result.insertedId;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new ApiError(409, 'You have already reviewed this product', 'REVIEW_EXISTS');
    }
    throw error;
  }

  const created = await reviews.findOne({ _id: insertedId });
  if (!created) {
    throw new ApiError(500, 'Created review could not be loaded', 'REVIEW_CREATE_FAILED');
  }
  await recalculateProductRating(productId);
  const names = await loadReviewerNames([buyerId]);
  return serializeReview(created, names.get(buyerId) ?? null);
}

export async function updateReview(
  reviewId: string,
  buyerId: string,
  input: UpdateReview
): Promise<Document | null> {
  const db = await getDb();
  const reviews = db.collection('reviews');
  const filter = { ...mongoIdFilter('_id', reviewId), buyerId };
  const current = await reviews.findOne(filter);
  if (!current) {
    return null;
  }
  if (current.status === 'removed') {
    throw new ApiError(409, 'This review has been removed by moderation', 'REVIEW_REMOVED');
  }

  const updatedAt = new Date();
  await reviews.updateOne(filter, { $set: { ...input, updatedAt } });
  const updated = await reviews.findOne(filter);
  if (!updated) {
    return null;
  }
  await recalculateProductRating(String(updated.productId));
  const names = await loadReviewerNames([buyerId]);
  return serializeReview(updated, names.get(buyerId) ?? null);
}

export async function deleteReview(reviewId: string, buyerId: string): Promise<boolean> {
  const reviews = (await getDb()).collection('reviews');
  const ownerFilter = { ...mongoIdFilter('_id', reviewId), buyerId };
  const review = await reviews.findOne(ownerFilter, { projection: { productId: 1, status: 1 } });
  if (!review) {
    return false;
  }
  if (review.status === 'removed') {
    throw new ApiError(409, 'This review has been removed by moderation', 'REVIEW_REMOVED');
  }

  const result = await reviews.deleteOne({
    ...ownerFilter,
    status: { $ne: 'removed' }
  });
  if (result.deletedCount === 0) {
    return false;
  }

  await recalculateProductRating(String(review.productId));
  return true;
}

export async function listProductReviews(
  productId: string,
  page: number,
  limit: number
): Promise<{ items: Document[]; pagination: Pagination }> {
  const product = await (await getDb()).collection('products').findOne({
    ...mongoIdFilter('_id', productId),
    status: 'approved'
  }, { projection: { _id: 1 } });
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  const reviews = (await getDb()).collection('reviews');
  const filter = { productId: String(product._id), status: { $ne: 'removed' } };
  const [documents, total] = await Promise.all([
    reviews.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    reviews.countDocuments(filter)
  ]);
  const names = await loadReviewerNames(documents.map((review) => String(review.buyerId)));

  return {
    items: documents.map((review) =>
      serializeReview(review, names.get(String(review.buyerId)) ?? null)
    ),
    pagination: createPagination(total, page, limit)
  };
}

export async function listLatestReviews(
  page: number,
  limit: number
): Promise<{ items: Document[]; pagination: Pagination }> {
  const reviews = (await getDb()).collection('reviews');
  const filter = { status: { $ne: 'removed' } };
  const [documents, total] = await Promise.all([
    reviews.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    reviews.countDocuments(filter)
  ]);
  const names = await loadReviewerNames(documents.map((review) => String(review.buyerId)));
  const products = await loadReviewProducts(documents.map((review) => String(review.productId)));

  return {
    items: documents.map((review) => {
      const product = products.get(String(review.productId));
      return {
        id: String(review._id),
        rating: review.rating,
        comment: review.comment,
        reviewerName: names.get(String(review.buyerId)) ?? null,
        product: product
          ? {
              id: String(product._id),
              name: product.name,
              previews: product.previews ?? []
            }
          : null,
        createdAt: review.createdAt
      };
    }),
    pagination: createPagination(total, page, limit)
  };
}
