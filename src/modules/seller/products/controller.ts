import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import {
  archiveSellerProduct,
  createSellerProduct,
  getSellerProduct,
  listSellerProducts,
  updateSellerProduct
} from './service';
import {
  createSellerProductSchema,
  sellerProductListQuerySchema,
  updateSellerProductSchema
} from './validation';

function requireSellerId(id: string | undefined): string {
  if (!id) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  return id;
}

function getProductId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid product ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const postSellerProduct: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = createSellerProductSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid product', 'VALIDATION_ERROR');
  }

  const product = await createSellerProduct(requireSellerId(req.user?.id), parsed.data);
  res.status(201).json({ success: true, data: product, message: 'Product submitted for review' });
});

export const getSellerProducts: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = sellerProductListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid product query', 'VALIDATION_ERROR');
  }

  const data = await listSellerProducts(
    requireSellerId(req.user?.id),
    parsed.data.page,
    parsed.data.limit
  );
  res.json({ success: true, data, message: 'Seller products retrieved' });
});

export const getSellerProductById: RequestHandler = asyncHandler(async (req, res) => {
  const product = await getSellerProduct(
    getProductId(req.params.id),
    requireSellerId(req.user?.id)
  );
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({ success: true, data: product, message: 'Seller product retrieved' });
});

export const patchSellerProduct: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = updateSellerProductSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid product update', 'VALIDATION_ERROR');
  }

  const product = await updateSellerProduct(
    getProductId(req.params.id),
    requireSellerId(req.user?.id),
    parsed.data
  );
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({ success: true, data: product, message: 'Product updated' });
});

export const deleteSellerProduct: RequestHandler = asyncHandler(async (req, res) => {
  const product = await archiveSellerProduct(
    getProductId(req.params.id),
    requireSellerId(req.user?.id)
  );
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({ success: true, data: product, message: 'Product archived' });
});
