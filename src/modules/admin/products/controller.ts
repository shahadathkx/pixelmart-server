import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import {
  approveProduct,
  archiveProduct,
  deleteProduct,
  getAdminProduct,
  listAdminProducts,
  rejectProduct
} from './service';
import { listProductsQuerySchema, rejectProductSchema } from './validation';

function getProductId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid product ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const getAdminProducts: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = listProductsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid product query', 'VALIDATION_ERROR');
  }

  const data = await listAdminProducts(parsed.data);
  res.json({ success: true, data, message: 'Products retrieved' });
});

export const getAdminProductById: RequestHandler = asyncHandler(async (req, res) => {
  const product = await getAdminProduct(getProductId(req.params.id));
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({ success: true, data: product, message: 'Product retrieved' });
});

export const patchApproveProduct: RequestHandler = asyncHandler(async (req, res) => {
  const product = await approveProduct(getProductId(req.params.id));
  res.json({ success: true, data: product, message: 'Product approved' });
});

export const patchRejectProduct: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = rejectProductSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'A rejection reason is required', 'VALIDATION_ERROR');
  }

  const product = await rejectProduct(getProductId(req.params.id), parsed.data);
  res.json({ success: true, data: product, message: 'Product rejected' });
});

export const patchArchiveProduct: RequestHandler = asyncHandler(async (req, res) => {
  const product = await archiveProduct(getProductId(req.params.id));
  res.json({ success: true, data: product, message: 'Product archived' });
});

export const deleteAdminProduct: RequestHandler = asyncHandler(async (req, res) => {
  const id = getProductId(req.params.id);
  const deleted = await deleteProduct(id);
  if (!deleted) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { id, deleted: true },
    message: 'Product deleted'
  });
});
