import type { RequestHandler } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getAdminStats } from './service';

export const getAdminStatsHandler: RequestHandler = asyncHandler(async (_req, res) => {
  const data = await getAdminStats();
  res.json({ success: true, data, message: 'Admin stats retrieved' });
});
