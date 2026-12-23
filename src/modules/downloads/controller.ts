import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { createDownloadUrl } from './service';

function requireId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(404, 'Download not found', 'DOWNLOAD_NOT_FOUND');
  }
  return id;
}

export const getProductDownload: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const data = await createDownloadUrl(
    req.user.id,
    requireId(req.params.orderId),
    requireId(req.params.productId)
  );
  res.json({ success: true, data, message: 'Download URL created' });
});
