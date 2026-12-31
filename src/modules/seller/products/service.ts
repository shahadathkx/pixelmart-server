import { isDeepStrictEqual } from 'node:util';
import type { Document } from 'mongodb';
import { getDb } from '../../../config/database';
import { ApiError } from '../../../utils/ApiError';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import { stripFileKeys } from '../../../utils/stripFileKeys';
import {
  getAllowedExtension,
  getSellerStoragePrefix
} from '../uploadPolicy';
import type {
  CreateSellerProduct,
  UpdateSellerProduct
} from './validation';

const reapprovalFields = new Set([
  'description',
  'price',
  'discountPrice',
  'fileType',
  'fileKey',
  'previews'
]);

function ownerFilter(sellerId: string): Document {
  return mongoIdFilter('sellerId', sellerId);
}

function productFilter(productId: string, sellerId: string): Document {
  return {
    $and: [
      mongoIdFilter('_id', productId),
      ownerFilter(sellerId)
    ]
  };
}

function validateSellerFileKey(fileKey: string, sellerId: string): void {
  const expectedPrefix = `${getSellerStoragePrefix(sellerId)}products/`;
  if (!fileKey.startsWith(expectedPrefix) || fileKey.includes('..')) {
    throw new ApiError(400, 'File key does not belong to this seller', 'INVALID_FILE_KEY');
  }

  const fileName = fileKey.slice(fileKey.lastIndexOf('/') + 1);
  getAllowedExtension(fileName);
}

function fileKeyFromUploadId(uploadId: string, sellerId: string): string {
  const fileKey = `${getSellerStoragePrefix(sellerId)}products/${uploadId}`;
  validateSellerFileKey(fileKey, sellerId);
  return fileKey;
}

function serializeSellerProduct(document: Document): unknown {
  return stripFileKeys({ ...document, id: String(document._id) });
}

export async function createSellerProduct(
  sellerId: string,
  input: CreateSellerProduct
): Promise<unknown> {
  const fileKey = input.uploadId
    ? fileKeyFromUploadId(input.uploadId, sellerId)
    : input.fileKey;
  if (!fileKey) {
    throw new ApiError(400, 'A valid upload is required', 'INVALID_FILE_KEY');
  }
  validateSellerFileKey(fileKey, sellerId);
  const productFields = { ...input };
  delete productFields.uploadId;
  delete productFields.fileKey;
  const db = await getDb();
  const now = new Date();
  const result = await db.collection('products').insertOne({
    ...productFields,
    fileKey,
    sellerId,
    totalSales: 0,
    status: 'pending',
    updateLog: [],
    createdAt: now,
    updatedAt: now
  });
  const product = await db.collection('products').findOne({ _id: result.insertedId });
  if (!product) {
    throw new ApiError(500, 'Created product could not be loaded', 'PRODUCT_CREATE_FAILED');
  }

  return serializeSellerProduct(product);
}

export async function listSellerProducts(
  sellerId: string,
  page: number,
  limit: number
): Promise<{ items: unknown[]; pagination: Pagination }> {
  const db = await getDb();
  const filter = ownerFilter(sellerId);
  const products = db.collection('products');
  const [items, total] = await Promise.all([
    products.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    products.countDocuments(filter)
  ]);

  return {
    items: items.map(serializeSellerProduct),
    pagination: createPagination(total, page, limit)
  };
}

export async function getSellerProduct(
  productId: string,
  sellerId: string
): Promise<unknown | null> {
  const db = await getDb();
  const product = await db.collection('products').findOne(productFilter(productId, sellerId));
  return product ? serializeSellerProduct(product) : null;
}

export async function updateSellerProduct(
  productId: string,
  sellerId: string,
  input: UpdateSellerProduct
): Promise<unknown | null> {
  const fileKey = input.uploadId
    ? fileKeyFromUploadId(input.uploadId, sellerId)
    : input.fileKey;
  if (fileKey !== undefined) {
    validateSellerFileKey(fileKey, sellerId);
  }

  const changes: Document = { ...input };
  delete changes.uploadId;
  delete changes.fileKey;
  if (fileKey !== undefined) {
    changes.fileKey = fileKey;
  }
  const db = await getDb();
  const products = db.collection('products');
  const filter = productFilter(productId, sellerId);
  const current = await products.findOne(filter);
  if (!current) {
    return null;
  }

  const nextPrice = changes.price ?? current.price;
  const nextDiscountPrice = changes.discountPrice === undefined
    ? current.discountPrice
    : changes.discountPrice;
  if (
    nextDiscountPrice !== null &&
    nextDiscountPrice !== undefined &&
    Number(nextDiscountPrice) > Number(nextPrice)
  ) {
    throw new ApiError(400, 'Discount price cannot exceed price', 'INVALID_DISCOUNT_PRICE');
  }

  const changedFields = Object.entries(changes)
    .filter(([field, value]) => !isDeepStrictEqual(current[field], value))
    .map(([field]) => field);
  if (changedFields.length === 0) {
    return serializeSellerProduct(current);
  }

  const now = new Date();
  const update: Document = {
    $set: { ...changes, updatedAt: now }
  };
  const fieldsRequiringApproval = changedFields.filter((field) => reapprovalFields.has(field));
  if (fieldsRequiringApproval.length > 0) {
    update.$set.status = 'pending';
    update.$push = {
      updateLog: {
        updatedAt: now,
        changedFields: fieldsRequiringApproval,
        status: 'pending'
      }
    };
  }

  const result = await products.updateOne(filter, update);
  if (result.matchedCount === 0) {
    return null;
  }

  const updated = await products.findOne(filter);
  return updated ? serializeSellerProduct(updated) : null;
}

export async function archiveSellerProduct(
  productId: string,
  sellerId: string
): Promise<unknown | null> {
  const db = await getDb();
  const filter = productFilter(productId, sellerId);
  const now = new Date();
  const result = await db.collection('products').updateOne(filter, {
    $set: { status: 'archived', archivedAt: now, updatedAt: now }
  });

  if (result.matchedCount === 0) {
    return null;
  }

  const product = await db.collection('products').findOne(filter);
  return product ? serializeSellerProduct(product) : null;
}
