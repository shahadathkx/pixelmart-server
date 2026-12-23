import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { createCheckout } from './service';
import { checkoutSchema } from './validation';
import { verifyCheckoutSession } from './verifyService';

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

export const getCheckoutVerification: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const sessionId = req.query.session_id;
  if (typeof sessionId !== 'string' || sessionId.trim().length === 0 || sessionId.length > 200) {
    throw new ApiError(400, 'A valid Stripe session_id is required', 'VALIDATION_ERROR');
  }

  const data = await verifyCheckoutSession(req.user.id, sessionId.trim());
  res.json({ success: true, data, message: 'Checkout verification completed' });
});
