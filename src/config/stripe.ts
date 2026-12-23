import Stripe from 'stripe';
import { env } from './env';
import { ApiError } from '../utils/ApiError';

let stripeClient: Stripe | undefined;

export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new ApiError(503, 'Stripe is not configured', 'STRIPE_UNAVAILABLE');
  }

  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }

  return stripeClient;
}
