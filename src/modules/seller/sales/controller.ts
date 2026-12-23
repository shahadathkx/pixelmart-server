import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getSellerEarnings, listSellerSales } from './service';
import { sellerSalesQuerySchema } from './validation';

function requireSellerId(id: string | undefined): string {
  if (!id) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  return id;
}

export const getSellerSales: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = sellerSalesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid sales query', 'VALIDATION_ERROR');
  }
  const data = await listSellerSales(requireSellerId(req.user?.id), parsed.data);
  res.json({ success: true, data, message: 'Seller sales retrieved' });
});

export const getSellerEarningsHandler: RequestHandler = asyncHandler(async (req, res) => {
  const data = await getSellerEarnings(requireSellerId(req.user?.id));
  res.json({ success: true, data, message: 'Seller earnings retrieved' });
});
