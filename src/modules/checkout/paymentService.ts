import { ObjectId, type Document } from 'mongodb';
import type Stripe from 'stripe';
import { getDb, getMongoClient } from '../../config/database';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';

interface OrderWithItems extends Document {
  buyerId: string;
  items: Array<{ productId: string; sellerId: string }>;
  payment?: { status?: string };
}

interface UserCart {
  cart?: string[];
}

function getOrderId(metadata: Stripe.Metadata | null): string {
  const orderId = metadata?.orderId;
  if (!orderId || !ObjectId.isValid(orderId)) {
    throw new ApiError(400, 'Stripe event has no valid order ID', 'INVALID_ORDER_METADATA');
  }
  return orderId;
}

function productObjectIds(productIds: string[]): (string | ObjectId)[] {
  const ids = new Map<string, string | ObjectId>();
  for (const id of productIds) {
    ids.set(id, id);
    if (ObjectId.isValid(id)) {
      ids.set(`${id}:objectId`, new ObjectId(id));
    }
  }
  return [...ids.values()];
}

export interface PaymentApplyResult {
  orderId: string;
  alreadyPaid: boolean;
}

export async function applySuccessfulPayment(
  checkoutSession: Stripe.Checkout.Session,
  expectedBuyerId?: string
): Promise<PaymentApplyResult> {
  const orderId = getOrderId(checkoutSession.metadata);
  const client = await getMongoClient();
  const db = client.db(env.DB_NAME);
  const session = client.startSession();
  const orderFilter = mongoIdFilter('_id', orderId);
  let didApply = false;

  try {
    await session.withTransaction(async () => {
      didApply = false;
      const orders = db.collection<OrderWithItems>('orders');
      const order = await orders.findOne(orderFilter, { session });
      if (!order) {
        throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
      }
      if (expectedBuyerId && String(order.buyerId) !== expectedBuyerId) {
        throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
      }
      if (order.payment?.status === 'paid') {
        return;
      }

      const paymentIntent = checkoutSession.payment_intent;
      const transactionId = typeof paymentIntent === 'string'
        ? paymentIntent
        : paymentIntent?.id ?? checkoutSession.id;
      const update = await orders.updateOne(
        { ...orderFilter, 'payment.status': { $ne: 'paid' } },
        {
          $set: {
            status: 'paid',
            'payment.status': 'paid',
            'payment.transactionId': transactionId,
            'payment.gateway': 'stripe',
            'payment.sessionId': checkoutSession.id,
            'payment.validatedAt': new Date(),
            updatedAt: new Date()
          }
        },
        { session }
      );
      if (update.modifiedCount === 0) {
        const latest = await orders.findOne(orderFilter, { session });
        if (latest?.payment?.status === 'paid') {
          return;
        }
        throw new ApiError(409, 'Payment could not be applied to this order', 'PAYMENT_UPDATE_FAILED');
      }

      const productIds = order.items.map((item) => String(item.productId));
      for (const productId of productIds) {
        const productFilter: Document = {
          _id: { $in: productObjectIds([productId]) }
        };
        await db.collection('products').updateOne(
          productFilter,
          { $inc: { totalSales: 1 }, $set: { updatedAt: new Date() } },
          { session }
        );
      }
      await db.collection<UserCart>('user').updateOne(
        mongoIdFilter('_id', String(order.buyerId)),
        { $pull: { cart: { $in: productIds } } },
        { session }
      );
      didApply = true;
    });
  } finally {
    await session.endSession();
  }

  return { orderId, alreadyPaid: !didApply };
}

export async function applyFailedPayment(
  orderId: string,
  sessionId?: string
): Promise<void> {
  if (!ObjectId.isValid(orderId)) {
    throw new ApiError(400, 'Stripe event has no valid order ID', 'INVALID_ORDER_METADATA');
  }

  const db = await getDb();
  const filter = {
    ...mongoIdFilter('_id', orderId),
    'payment.status': { $ne: 'paid' }
  };
  const update: Document = {
    $set: {
      status: 'failed',
      'payment.status': 'failed',
      'payment.gateway': 'stripe',
      updatedAt: new Date()
    }
  };
  if (sessionId) {
    update.$set['payment.sessionId'] = sessionId;
  }
  const result = await db.collection('orders').updateOne(filter, update);
  if (result.matchedCount === 0) {
    const order = await db.collection('orders').findOne(mongoIdFilter('_id', orderId));
    if (!order) {
      throw new ApiError(404, 'Order not found', 'ORDER_NOT_FOUND');
    }
  }
}

export function orderIdFromMetadata(metadata: Stripe.Metadata | null): string | null {
  const id = metadata?.orderId;
  return id && ObjectId.isValid(id) ? id : null;
}
