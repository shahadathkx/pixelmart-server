import type Stripe from 'stripe';
import { getDb } from '../../config/database';
import { getStripeClient } from '../../config/stripe';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import {
  applyFailedPayment,
  applySuccessfulPayment,
  orderIdFromMetadata
} from './paymentService';

export interface CheckoutVerification {
  orderId: string;
  status: string;
  verified: boolean;
  alreadyPaid?: boolean;
}

function isPaid(session: Stripe.Checkout.Session): boolean {
  return session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
}

export async function verifyCheckoutSession(
  buyerId: string,
  sessionId: string
): Promise<CheckoutVerification> {
  const stripe = getStripeClient();
  let checkoutSession: Stripe.Checkout.Session;
  try {
    checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (error) {
    console.error('Could not verify Stripe Checkout Session', error);
    throw new ApiError(502, 'Checkout session could not be verified', 'STRIPE_VERIFY_FAILED');
  }

  const orderId = orderIdFromMetadata(checkoutSession.metadata);
  if (!orderId) {
    throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }
  const order = await (await getDb()).collection('orders').findOne({
    ...mongoIdFilter('_id', orderId),
    buyerId
  });
  if (!order || order.payment?.sessionId !== checkoutSession.id) {
    throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
  }

  if (isPaid(checkoutSession)) {
    const result = await applySuccessfulPayment(checkoutSession, buyerId);
    return { orderId, status: 'paid', verified: true, alreadyPaid: result.alreadyPaid };
  }

  if (checkoutSession.status === 'expired') {
    await applyFailedPayment(orderId, checkoutSession.id);
    return { orderId, status: 'failed', verified: false };
  }

  return {
    orderId,
    status: order.payment?.status === 'failed' ? 'failed' : 'pending',
    verified: false
  };
}
