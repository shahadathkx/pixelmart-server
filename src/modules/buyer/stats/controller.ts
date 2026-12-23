import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getBuyerStats } from './service';

export const getBuyerStatsHandler: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const data = await getBuyerStats(req.user.id);
  res.json({ success: true, data, message: 'Buyer stats retrieved' });
});
