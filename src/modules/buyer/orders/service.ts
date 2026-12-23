import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import { stripFileKeys } from '../../../utils/stripFileKeys';

function serializeOrder(order: Document): unknown {
  const { payment, ...data } = order;
  const safePayment = payment
    ? Object.fromEntries(Object.entries(payment).filter(([key]) => key !== 'sessionId'))
    : {};
  return stripFileKeys({
    ...data,
    id: String(order._id),
    payment: safePayment
  });
}

export async function listBuyerOrders(
  buyerId: string,
  page: number,
  limit: number
): Promise<{ items: unknown[]; pagination: Pagination }> {
  const orders = (await getDb()).collection('orders');
  const filter = { buyerId };
  const [documents, total] = await Promise.all([
    orders.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    orders.countDocuments(filter)
  ]);
  return {
    items: documents.map(serializeOrder),
    pagination: createPagination(total, page, limit)
  };
}

export async function getBuyerOrder(
  buyerId: string,
  orderId: string
): Promise<unknown | null> {
  const order = await (await getDb()).collection('orders').findOne({
    ...mongoIdFilter('_id', orderId),
    buyerId
  });
  return order ? serializeOrder(order) : null;
}
