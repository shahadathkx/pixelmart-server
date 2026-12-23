import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createReview,
  deleteReview,
  listLatestReviews,
  listProductReviews,
  updateReview
} from './service';
import {
  createReviewSchema,
  reviewListQuerySchema,
  updateReviewSchema
} from './validation';

function requireUserId(id: string | undefined): string {
  if (!id) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  return id;
}

function requireId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const postReview: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review', 'VALIDATION_ERROR');
  }
  const data = await createReview(requireUserId(req.user?.id), parsed.data);
  res.status(201).json({ success: true, data, message: 'Review created' });
});

export const patchReview: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = updateReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review update', 'VALIDATION_ERROR');
  }
  const review = await updateReview(
    requireId(req.params.id),
    requireUserId(req.user?.id),
    parsed.data
  );
  if (!review) {
    throw new ApiError(404, 'Review not found', 'REVIEW_NOT_FOUND');
  }

  res.json({ success: true, data: review, message: 'Review updated' });
});

export const deleteOwnReview: RequestHandler = asyncHandler(async (req, res) => {
  const id = requireId(req.params.id);
  const deleted = await deleteReview(id, requireUserId(req.user?.id));
  if (!deleted) {
    throw new ApiError(404, 'Review not found', 'REVIEW_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { id, deleted: true },
    message: 'Review deleted'
  });
});

export const getProductReviews: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = reviewListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review query', 'VALIDATION_ERROR');
  }
  const data = await listProductReviews(
    requireId(req.params.id),
    parsed.data.page,
    parsed.data.limit
  );
  res.json({ success: true, data, message: 'Reviews retrieved' });
});

export const getLatestReviews: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = reviewListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review query', 'VALIDATION_ERROR');
  }
  const data = await listLatestReviews(parsed.data.page, parsed.data.limit);
  res.json({ success: true, data, message: 'Latest reviews retrieved' });
});
