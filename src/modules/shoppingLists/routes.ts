import { Router, type RequestHandler } from 'express';
import { verifyToken } from '../../middlewares/auth';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import type { ShoppingListField } from './service';
import {
  addShoppingListProduct,
  listShoppingList,
  removeShoppingListProduct
} from './service';
import { shoppingListQuerySchema } from './validation';

function requireUserId(id: string | undefined): string {
  if (!id) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  return id;
}

function requireProductId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid product ID', 'VALIDATION_ERROR');
  }
  return id;
}

export function createShoppingListRouter(field: ShoppingListField) {
  const router = Router();
  router.use(verifyToken);

  const getList: RequestHandler = asyncHandler(async (req, res) => {
    const parsed = shoppingListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new ApiError(400, 'Invalid list query', 'VALIDATION_ERROR');
    }

    const data = await listShoppingList(
      requireUserId(req.user?.id),
      field,
      parsed.data.page,
      parsed.data.limit
    );
    res.json({ success: true, data, message: `${field} retrieved` });
  });

  const postProduct: RequestHandler = asyncHandler(async (req, res) => {
    const product = await addShoppingListProduct(
      requireUserId(req.user?.id),
      field,
      requireProductId(req.params.productId)
    );
    res.status(201).json({ success: true, data: product, message: `Product added to ${field}` });
  });

  const deleteProduct: RequestHandler = asyncHandler(async (req, res) => {
    const productId = requireProductId(req.params.productId);
    const removed = await removeShoppingListProduct(
      requireUserId(req.user?.id),
      field,
      productId
    );
    res.json({
      success: true,
      data: { productId, removed },
      message: `Product removed from ${field}`
    });
  });

  router.get('/', getList);
  router.post('/:productId', postProduct);
  router.delete('/:productId', deleteProduct);
  return router;
}
