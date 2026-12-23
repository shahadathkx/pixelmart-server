import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { createCheckout } from './service';
import { checkoutSchema } from './validation';

export const postCheckout: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid checkout request', 'VALIDATION_ERROR');
  }

  const data = await createCheckout(req.user.id, parsed.data);
  res.status(201).json({ success: true, data, message: 'Checkout session created' });
});
