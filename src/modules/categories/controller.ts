import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listAllCategories,
  listActiveCategories,
  toggleCategory,
  updateCategory
} from './service';
import {
  categoryListQuerySchema,
  createCategorySchema,
  updateCategorySchema
} from './validation';

function getCategoryId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid category ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const getCategories: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = categoryListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid category query', 'VALIDATION_ERROR');
  }

  const data = await listActiveCategories(parsed.data.page, parsed.data.limit);
  res.json({ success: true, data, message: 'Categories retrieved' });
});

export const getAdminCategories: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = categoryListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid category query', 'VALIDATION_ERROR');
  }

  const data = await listAllCategories(parsed.data.page, parsed.data.limit);
  res.json({ success: true, data, message: 'Categories retrieved' });
});

export const getAdminCategoryById: RequestHandler = asyncHandler(async (req, res) => {
  const category = await getCategory(getCategoryId(req.params.id));
  if (!category) {
    throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  res.json({ success: true, data: category, message: 'Category retrieved' });
});

export const postCategory: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = createCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid category', 'VALIDATION_ERROR');
  }

  const category = await createCategory(parsed.data);
  res.status(201).json({ success: true, data: category, message: 'Category created' });
});

export const patchCategory: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = updateCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid category update', 'VALIDATION_ERROR');
  }

  const category = await updateCategory(getCategoryId(req.params.id), parsed.data);
  if (!category) {
    throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  res.json({ success: true, data: category, message: 'Category updated' });
});

export const patchCategoryToggle: RequestHandler = asyncHandler(async (req, res) => {
  const category = await toggleCategory(getCategoryId(req.params.id));
  if (!category) {
    throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  res.json({ success: true, data: category, message: 'Category status updated' });
});

export const deleteAdminCategory: RequestHandler = asyncHandler(async (req, res) => {
  const deleted = await deleteCategory(getCategoryId(req.params.id));
  if (!deleted) {
    throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { id: req.params.id, deleted: true },
    message: 'Category deleted'
  });
});
