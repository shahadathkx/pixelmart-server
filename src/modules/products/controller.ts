import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getApprovedProduct,
  listProducts,
  parseProductListQuery
} from './service';

export const getProducts: RequestHandler = asyncHandler(async (req, res) => {
  const query = parseProductListQuery(req.query);
  const data = await listProducts(query);
  res.json({ success: true, data, message: 'Products retrieved' });
});

export const getFeaturedProducts: RequestHandler = asyncHandler(async (req, res) => {
  const query = parseProductListQuery(req.query);
  const data = await listProducts({ ...query, page: 1, limit: 6, sort: 'newest' });
  res.json({ success: true, data, message: 'Featured products retrieved' });
});

export const getTrendingProducts: RequestHandler = asyncHandler(async (req, res) => {
  const query = parseProductListQuery(req.query);
  const data = await listProducts({ ...query, sort: 'best_selling' });
  res.json({ success: true, data, message: 'Trending products retrieved' });
});

export const getRecentProducts: RequestHandler = asyncHandler(async (req, res) => {
  const query = parseProductListQuery(req.query);
  const data = await listProducts({ ...query, sort: 'newest' });
  res.json({ success: true, data, message: 'Recent products retrieved' });
});

export const getProductById: RequestHandler = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid product ID', 'VALIDATION_ERROR');
  }

  const product = await getApprovedProduct(id);
  if (!product) {
    throw new ApiError(404, 'Product not found', 'PRODUCT_NOT_FOUND');
  }

  res.json({ success: true, data: product, message: 'Product retrieved' });
});
