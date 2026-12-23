import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { listAdminOrders, listAdminPayments } from './service';
import { adminOrdersQuerySchema, adminPaymentsQuerySchema } from './validation';

export const getAdminOrders: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = adminOrdersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid orders query', 'VALIDATION_ERROR');
  }
  const data = await listAdminOrders(parsed.data);
  res.json({ success: true, data, message: 'Orders retrieved' });
});

export const getAdminPayments: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = adminPaymentsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid payments query', 'VALIDATION_ERROR');
  }
  const data = await listAdminPayments(parsed.data);
  res.json({ success: true, data, message: 'Payments retrieved' });
});
