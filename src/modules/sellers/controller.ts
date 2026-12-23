import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { getPublicSellerProfile, listFeaturedSellers } from './service';
import { sellerListQuerySchema } from './validation';

function parseQuery(query: unknown) {
  const parsed = sellerListQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid seller query', 'VALIDATION_ERROR');
  }
  return parsed.data;
}

function getSellerId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid seller ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const getFeaturedSellers: RequestHandler = asyncHandler(async (req, res) => {
  const data = await listFeaturedSellers(parseQuery(req.query));
  res.json({ success: true, data, message: 'Featured sellers retrieved' });
});

export const getSellerProfile: RequestHandler = asyncHandler(async (req, res) => {
  const data = await getPublicSellerProfile(getSellerId(req.params.id), parseQuery(req.query));
  if (!data) {
    throw new ApiError(404, 'Seller not found', 'SELLER_NOT_FOUND');
  }
  res.json({ success: true, data, message: 'Seller profile retrieved' });
});
