import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getSellerStats } from './service';

export const getSellerStatsHandler: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const data = await getSellerStats(req.user.id);
  res.json({ success: true, data, message: 'Seller stats retrieved' });
});
