import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getBuyerOrder, listBuyerOrders } from './service';
import { buyerOrdersQuerySchema } from './validation';

function requireUserId(id: string | undefined): string {
  if (!id) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  return id;
}

function getOrderId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid order ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const getBuyerOrders: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = buyerOrdersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid order query', 'VALIDATION_ERROR');
  }

  const data = await listBuyerOrders(
    requireUserId(req.user?.id),
    parsed.data.page,
    parsed.data.limit
  );
  res.json({ success: true, data, message: 'Orders retrieved' });
});

export const getBuyerOrderById: RequestHandler = asyncHandler(async (req, res) => {
  const order = await getBuyerOrder(
    requireUserId(req.user?.id),
    getOrderId(req.params.id)
  );
  if (!order) {
    throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  res.json({ success: true, data: order, message: 'Order retrieved' });
});
