import type { Document } from 'mongodb';
import { env } from '../../config/env';
import { getDb } from '../../config/database';
import { getSupabaseClient } from '../../config/supabase';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';

const SIGNED_URL_SECONDS = 60;

export async function createDownloadUrl(
  buyerId: string,
  orderId: string,
  productId: string
): Promise<{ url: string; expiresIn: number }> {
  const order = await (await getDb()).collection('orders').findOne({
    ...mongoIdFilter('_id', orderId),
    buyerId,
    'payment.status': 'paid',
    items: { $elemMatch: { productId } }
  }, {
    projection: { 'items.$': 1 }
  });
  const item = order && Array.isArray(order.items)
    ? order.items[0] as Document | undefined
    : undefined;
  if (!item || typeof item.fileKey !== 'string' || item.fileKey.length === 0) {
    throw new ApiError(404, 'Download not found', 'DOWNLOAD_NOT_FOUND');
  }

  const { data, error } = await getSupabaseClient()
    .storage
    .from(env.SUPABASE_BUCKET)
    .createSignedUrl(item.fileKey, SIGNED_URL_SECONDS);
  if (error || !data?.signedUrl) {
    console.error('Could not create a signed product download URL', error);
    throw new ApiError(502, 'Download URL could not be created', 'DOWNLOAD_URL_FAILED');
  }

  return { url: data.signedUrl, expiresIn: SIGNED_URL_SECONDS };
}
