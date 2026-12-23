import type { RequestHandler } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { listProducts, parseProductListQuery } from './service';

export const getProducts: RequestHandler = asyncHandler(async (req, res) => {
  const query = parseProductListQuery(req.query);
  const data = await listProducts(query);
  res.json({ success: true, data, message: 'Products retrieved' });
});
