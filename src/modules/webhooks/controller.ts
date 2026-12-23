import type { RequestHandler } from 'express';
import type Stripe from 'stripe';
import { env } from '../../config/env';
import { getStripeClient } from '../../config/stripe';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  applyFailedPayment,
  applySuccessfulPayment,
  orderIdFromMetadata
} from '../checkout/paymentService';

function isPaidSession(session: Stripe.Checkout.Session): boolean {
  return session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
}

export const postStripeWebhook: RequestHandler = asyncHandler(async (req, res) => {
  const signature = req.get('stripe-signature');
  if (!signature || !Buffer.isBuffer(req.body)) {
    throw new ApiError(400, 'Stripe signature and raw request body are required', 'STRIPE_SIGNATURE_INVALID');
  }
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(503, 'Stripe webhook is not configured', 'STRIPE_WEBHOOK_UNAVAILABLE');
  }

  let event: Stripe.Event;
  try {
    event = getStripeClient().webhooks.constructEvent(
      req.body,
      signature,
      env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    console.warn('Stripe webhook signature verification failed', error);
    throw new ApiError(400, 'Stripe signature is invalid', 'STRIPE_SIGNATURE_INVALID');
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      if (isPaidSession(checkoutSession)) {
        await applySuccessfulPayment(checkoutSession);
      }
      break;
    }
    case 'checkout.session.expired':
    case 'checkout.session.async_payment_failed': {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      const orderId = orderIdFromMetadata(checkoutSession.metadata);
      if (orderId) {
        await applyFailedPayment(orderId, checkoutSession.id);
      }
      break;
    }
    case 'payment_intent.payment_failed': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const orderId = orderIdFromMetadata(paymentIntent.metadata);
      if (orderId) {
        await applyFailedPayment(orderId);
      }
      break;
    }
    default:
      break;
  }

  res.json({ success: true, data: { received: true }, message: 'Webhook received' });
});
