import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { listAdminReviews, removeReview } from './service';
import { adminReviewsQuerySchema, moderateReviewSchema } from './validation';

function getReviewId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid review ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const getAdminReviews: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = adminReviewsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review query', 'VALIDATION_ERROR');
  }
  const data = await listAdminReviews(parsed.data);
  res.json({ success: true, data, message: 'Reviews retrieved' });
});

export const deleteAdminReview: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = moderateReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'A moderation reason is required', 'VALIDATION_ERROR');
  }
  const data = await removeReview(getReviewId(req.params.id), parsed.data);
  res.json({ success: true, data, message: 'Review removed' });
});
