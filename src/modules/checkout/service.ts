import { ObjectId, type Document } from 'mongodb';
import Stripe from 'stripe';
import { env } from '../../config/env';
import { getDb } from '../../config/database';
import { getStripeClient } from '../../config/stripe';
import { ApiError } from '../../utils/ApiError';
import type { CheckoutInput } from './validation';

interface PricedProduct extends Document {
  name: string;
  sellerId: string;
  price: number;
  discountPrice?: number | null;
  fileKey: string;
  fileType?: string;
}

function idsForQuery(ids: string[]): (string | ObjectId)[] {
  const result = new Map<string, string | ObjectId>();
  for (const id of ids) {
    result.set(id, id);
    if (/^[\da-f]{24}$/i.test(id)) {
      result.set(`${id}:objectId`, new ObjectId(id));
    }
  }
  return [...result.values()];
}

function cents(value: number): number {
  const result = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(result) || result < 0) {
    throw new ApiError(400, 'Product has an invalid price', 'INVALID_PRODUCT_PRICE');
  }
  return result;
}

function dollars(value: number): number {
  return Number((value / 100).toFixed(2));
}

export interface CheckoutResult {
  orderId: string;
  checkoutUrl: string;
  sessionId: string;
  subtotal: number;
  discount: number;
  total: number;
}

export async function createCheckout(
  buyerId: string,
  input: CheckoutInput
): Promise<CheckoutResult> {
  const productIds = [...new Set(input.productIds)];
  const db = await getDb();
  const orderCollection = db.collection('orders');
  const ownedOrders = await orderCollection.find({
    buyerId,
    'payment.status': 'paid',
    'items.productId': { $in: productIds }
  }, { projection: { 'items.productId': 1 } }).toArray();
  const ownedProductIds = new Set(
    ownedOrders.flatMap((order) =>
      Array.isArray(order.items)
        ? order.items.map((item: Document) => String(item.productId))
        : []
    )
  );
  const requestedIds = productIds.filter((id) => !ownedProductIds.has(id));
  if (requestedIds.length === 0) {
    throw new ApiError(400, 'No new products are available for purchase', 'NO_PURCHASABLE_PRODUCTS');
  }

  const productFilter: Document = {
    _id: { $in: idsForQuery(requestedIds) },
    status: 'approved'
  };
  const rawProducts = await db.collection<PricedProduct>('products').find(productFilter).toArray();
  const productsById = new Map(rawProducts.map((product) => [String(product._id), product]));
  const products = requestedIds.flatMap((id) => {
    const product = productsById.get(id);
    return product && String(product.sellerId) !== buyerId ? [product] : [];
  });

  if (products.length === 0) {
    throw new ApiError(400, 'No new products are available for purchase', 'NO_PURCHASABLE_PRODUCTS');
  }

  const commissionRate = env.COMMISSION_RATE ?? 0.1;
  const items = products.map((product) => {
    const originalPriceCents = cents(product.price);
    const effectivePriceCents = cents(
      product.discountPrice === undefined || product.discountPrice === null
        ? product.price
        : product.discountPrice
    );
    if (effectivePriceCents > originalPriceCents) {
      throw new ApiError(400, 'Product discount price is invalid', 'INVALID_PRODUCT_PRICE');
    }
    const commissionCents = Math.round(effectivePriceCents * commissionRate);
    return {
      productId: String(product._id),
      name: product.name,
      fileType: product.fileType ?? null,
      price: dollars(effectivePriceCents),
      originalPrice: dollars(originalPriceCents),
      sellerId: String(product.sellerId),
      commissionRate,
      commissionAmount: dollars(commissionCents),
      netAmount: dollars(effectivePriceCents - commissionCents),
      fileKey: product.fileKey
    };
  });
  const subtotalCents = items.reduce((total, item) => total + cents(item.originalPrice), 0);
  const totalCents = items.reduce((total, item) => total + cents(item.price), 0);
  const discountCents = subtotalCents - totalCents;
  const now = new Date();
  const orderId = new ObjectId();
  const order = {
    _id: orderId,
    buyerId,
    status: 'pending',
    items,
    subtotal: dollars(subtotalCents),
    discount: dollars(discountCents),
    total: dollars(totalCents),
    currency: 'usd',
    payment: { status: 'pending', gateway: 'stripe' },
    createdAt: now,
    updatedAt: now
  };
  const stripe = getStripeClient();
  await orderCollection.insertOne(order);

  const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((item) => ({
    price_data: {
      currency: 'usd',
      product_data: { name: item.name },
      unit_amount: cents(item.price)
    },
    quantity: 1
  }));
  let stripeSession: Stripe.Checkout.Session;
  try {
    stripeSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: stripeLineItems,
      success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/cancelled`,
      metadata: { orderId: orderId.toHexString() },
      payment_intent_data: { metadata: { orderId: orderId.toHexString() } }
    });
  } catch (error) {
    console.error('Could not create Stripe Checkout Session', error);
    await orderCollection.updateOne({ _id: orderId, 'payment.status': 'pending' }, {
      $set: { status: 'failed', 'payment.status': 'failed', updatedAt: new Date() }
    });
    throw new ApiError(502, 'Checkout session could not be created', 'STRIPE_SESSION_FAILED');
  }

  if (!stripeSession.url) {
    await orderCollection.updateOne({ _id: orderId, 'payment.status': 'pending' }, {
      $set: { status: 'failed', 'payment.status': 'failed', updatedAt: new Date() }
    });
    throw new ApiError(502, 'Checkout session URL was not returned', 'STRIPE_SESSION_FAILED');
  }
  await orderCollection.updateOne({ _id: orderId }, {
    $set: {
      'payment.sessionId': stripeSession.id,
      updatedAt: new Date()
    }
  });

  return {
    orderId: orderId.toHexString(),
    checkoutUrl: stripeSession.url,
    sessionId: stripeSession.id,
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total
  };
}
