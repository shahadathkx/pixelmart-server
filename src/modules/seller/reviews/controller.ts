import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { listSellerReviews } from './service';
import { sellerReviewsQuerySchema } from './validation';

export const getSellerReviews: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const parsed = sellerReviewsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid review query', 'VALIDATION_ERROR');
  }

  const data = await listSellerReviews(req.user.id, parsed.data);
  res.json({ success: true, data, message: 'Seller reviews retrieved' });
});
