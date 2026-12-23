import { z } from 'zod';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { createPagination, type Pagination } from '../../utils/pagination';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import type { CreateCategory, UpdateCategory } from './validation';

const categorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  image: z.string().nullable().optional(),
  isActive: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

function serializeCategory(document: Record<string, unknown>): Category {
  const parsed = categorySchema.safeParse(document);
  if (!parsed.success) {
    throw new ApiError(500, 'Category record is invalid', 'CATEGORY_RECORD_INVALID');
  }

  return { id: String(document._id), ...parsed.data };
}

export async function listActiveCategories(
  page: number,
  limit: number
): Promise<{ items: Category[]; pagination: Pagination }> {
  const db = await getDb();
  const [result] = await db.collection('categories').aggregate([
    { $match: { isActive: true } },
    {
      $facet: {
        items: [
          { $sort: { name: 1, _id: 1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              name: 1,
              slug: 1,
              description: 1,
              image: 1,
              isActive: 1,
              createdAt: 1,
              updatedAt: 1
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  ]).toArray();
  const total = result?.total[0]?.value ?? 0;

  return {
    items: (result?.items ?? []).map(serializeCategory),
    pagination: createPagination(total, page, limit)
  };
}

export async function listAllCategories(
  page: number,
  limit: number
): Promise<{ items: Category[]; pagination: Pagination }> {
  const db = await getDb();
  const [result] = await db.collection('categories').aggregate([
    {
      $facet: {
        items: [
          { $sort: { name: 1, _id: 1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              name: 1,
              slug: 1,
              description: 1,
              image: 1,
              isActive: 1,
              createdAt: 1,
              updatedAt: 1
            }
          }
        ],
        total: [{ $count: 'value' }]
      }
    }
  ]).toArray();
  const total = result?.total[0]?.value ?? 0;

  return {
    items: (result?.items ?? []).map(serializeCategory),
    pagination: createPagination(total, page, limit)
  };
}

export async function getCategory(id: string): Promise<Category | null> {
  const category = await (await getDb())
    .collection('categories')
    .findOne(mongoIdFilter('_id', id));
  return category ? serializeCategory(category) : null;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const db = await getDb();
  const categories = db.collection('categories');
  const category = await categories.findOne(mongoIdFilter('_id', id));
  if (!category) {
    return false;
  }

  const product = await db.collection('products').findOne({
    $or: [
      mongoIdFilter('category', id),
      { category: category.slug }
    ]
  });
  if (product) {
    throw new ApiError(409, 'Category is still used by products', 'CATEGORY_IN_USE');
  }

  const result = await categories.deleteOne({ _id: category._id });
  return result.deletedCount === 1;
}

export async function createCategory(input: CreateCategory): Promise<Category> {
  const db = await getDb();
  const categories = db.collection('categories');
  if (await categories.findOne({ slug: input.slug })) {
    throw new ApiError(409, 'Category slug already exists', 'CATEGORY_SLUG_EXISTS');
  }

  const now = new Date();
  const result = await categories.insertOne({
    ...input,
    isActive: true,
    createdAt: now,
    updatedAt: now
  });
  const category = await categories.findOne({ _id: result.insertedId });
  if (!category) {
    throw new ApiError(500, 'Created category could not be loaded', 'CATEGORY_CREATE_FAILED');
  }

  return serializeCategory(category);
}

export async function updateCategory(
  id: string,
  input: UpdateCategory
): Promise<Category | null> {
  const db = await getDb();
  const categories = db.collection('categories');
  if (input.slug) {
    const categoryWithSlug = await categories.findOne({ slug: input.slug });
    if (categoryWithSlug && String(categoryWithSlug._id) !== id) {
      throw new ApiError(409, 'Category slug already exists', 'CATEGORY_SLUG_EXISTS');
    }
  }

  const result = await categories.updateOne(mongoIdFilter('_id', id), {
    $set: { ...input, updatedAt: new Date() }
  });
  if (result.matchedCount === 0) {
    return null;
  }

  const category = await categories.findOne(mongoIdFilter('_id', id));
  return category ? serializeCategory(category) : null;
}

export async function toggleCategory(id: string): Promise<Category | null> {
  const db = await getDb();
  const categories = db.collection('categories');
  const result = await categories.updateOne(mongoIdFilter('_id', id), [
    {
      $set: {
        isActive: { $not: [{ $ifNull: ['$isActive', false] }] },
        updatedAt: new Date()
      }
    }
  ]);
  if (result.matchedCount === 0) {
    return null;
  }

  const category = await categories.findOne(mongoIdFilter('_id', id));
  return category ? serializeCategory(category) : null;
}
