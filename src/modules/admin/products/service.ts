import type { Document } from 'mongodb';
import { env } from '../../../config/env';
import { getDb } from '../../../config/database';
import { getSupabaseClient } from '../../../config/supabase';
import { ApiError } from '../../../utils/ApiError';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import { stripFileKeys } from '../../../utils/stripFileKeys';
import type { ListProductsQuery, RejectProduct } from './validation';

function serializeAdminProduct(document: Document): unknown {
  return stripFileKeys({ ...document, id: String(document._id) });
}

export async function listAdminProducts(query: ListProductsQuery): Promise<{
  items: unknown[];
  pagination: Pagination;
}> {
  const filter: Document = {};
  if (query.status) {
    filter.status = query.status;
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.sellerId) {
    Object.assign(filter, mongoIdFilter('sellerId', query.sellerId));
  }
  if (query.search) {
    filter.$text = { $search: query.search };
  }

  const products = (await getDb()).collection('products');
  const [documents, total] = await Promise.all([
    products.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    products.countDocuments(filter)
  ]);

  return {
    items: documents.map(serializeAdminProduct),
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function getAdminProduct(id: string): Promise<unknown | null> {
  const db = await getDb();
  const product = await db.collection('products').findOne(mongoIdFilter('_id', id));
  if (!product) {
    return null;
  }

  let seller: Document | null = null;
  if (product.sellerId !== undefined && product.sellerId !== null) {
    seller = await db.collection('user').findOne(
      mongoIdFilter('_id', String(product.sellerId)),
      { projection: { name: 1, email: 1, image: 1 } }
    );
  }

  return stripFileKeys({
    ...product,
    id: String(product._id),
    seller: seller
      ? {
          id: String(seller._id),
          name: seller.name ?? null,
          email: seller.email ?? null,
          image: seller.image ?? null
        }
      : null
  });
}

async function updatePendingProduct(
  id: string,
  update: Document
): Promise<unknown> {
  const products = (await getDb()).collection('products');
  const productFilter = { ...mongoIdFilter('_id', id), status: 'pending' };
  const result = await products.updateOne(productFilter, update);
  if (result.matchedCount === 0) {
    const product = await products.findOne(mongoIdFilter('_id', id));
    if (!product) {
      throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
    }
    throw new ApiError(409, 'Only pending products can be moderated', 'PRODUCT_NOT_PENDING');
  }

  const updated = await products.findOne(mongoIdFilter('_id', id));
  if (!updated) {
    throw new ApiError(500, 'Moderated product could not be loaded', 'PRODUCT_UPDATE_FAILED');
  }
  return serializeAdminProduct(updated);
}

export function approveProduct(id: string): Promise<unknown> {
  return updatePendingProduct(id, {
    $set: { status: 'approved', reviewedAt: new Date(), updatedAt: new Date() },
    $unset: { rejectionReason: '' }
  });
}

export function rejectProduct(id: string, input: RejectProduct): Promise<unknown> {
  const now = new Date();
  return updatePendingProduct(id, {
    $set: {
      status: 'rejected',
      rejectionReason: input.reason,
      reviewedAt: now,
      updatedAt: now
    }
  });
}

export async function archiveProduct(id: string): Promise<unknown> {
  const products = (await getDb()).collection('products');
  const productFilter = mongoIdFilter('_id', id);
  const now = new Date();
  const result = await products.updateOne(productFilter, {
    $set: { status: 'archived', archivedAt: now, updatedAt: now }
  });
  if (result.matchedCount === 0) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  const product = await products.findOne(productFilter);
  if (!product) {
    throw new ApiError(500, 'Archived product could not be loaded', 'PRODUCT_UPDATE_FAILED');
  }
  return serializeAdminProduct(product);
}

export async function deleteProduct(id: string): Promise<boolean> {
  const db = await getDb();
  const products = db.collection('products');
  const product = await products.findOne(mongoIdFilter('_id', id));
  if (!product) {
    return false;
  }

  if (typeof product.fileKey === 'string' && product.fileKey.length > 0) {
    const { error } = await getSupabaseClient()
      .storage
      .from(env.SUPABASE_BUCKET)
      .remove([product.fileKey]);
    if (error) {
      console.error('Could not remove the product file from Supabase', error);
      throw new ApiError(502, 'Product file could not be removed', 'STORAGE_DELETE_FAILED');
    }
  }

  const result = await products.deleteOne({ _id: product._id });
  return result.deletedCount === 1;
}
