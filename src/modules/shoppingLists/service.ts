import { ObjectId, type Document } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../utils/pagination';
import { stripFileKeys } from '../../utils/stripFileKeys';

export type ShoppingListField = 'cart' | 'wishlist';

interface UserShoppingLists {
  cart?: string[];
  wishlist?: string[];
}

function productIdsForQuery(ids: unknown[]): (string | ObjectId)[] {
  const result = new Map<string, string | ObjectId>();
  for (const id of ids) {
    if (typeof id !== 'string' && !(id instanceof ObjectId)) {
      continue;
    }

    const value = String(id);
    result.set(value, value);
    if (/^[\da-f]{24}$/i.test(value)) {
      result.set(`${value}:objectId`, new ObjectId(value));
    }
  }
  return [...result.values()];
}

function serializeProduct(product: Document): unknown {
  return stripFileKeys({ ...product, id: String(product._id) });
}

export async function listShoppingList(
  userId: string,
  field: ShoppingListField,
  page: number,
  limit: number
): Promise<{ items: unknown[]; pagination: Pagination }> {
  const db = await getDb();
  const user = await db.collection('user').findOne(mongoIdFilter('_id', userId), {
    projection: { [field]: 1 }
  });
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  const storedIds = Array.isArray(user[field]) ? user[field] as unknown[] : [];
  const ids = [...new Set(storedIds.map(String))];
  if (ids.length === 0) {
    return { items: [], pagination: createPagination(0, page, limit) };
  }

  const productFilter: Document = {
    _id: { $in: productIdsForQuery(storedIds) },
    status: 'approved'
  };
  const products = await db.collection('products').find(productFilter).toArray();
  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const availableProducts = ids.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
  const start = (page - 1) * limit;

  return {
    items: availableProducts.slice(start, start + limit).map(serializeProduct),
    pagination: createPagination(availableProducts.length, page, limit)
  };
}

export async function addShoppingListProduct(
  userId: string,
  field: ShoppingListField,
  productId: string
): Promise<unknown> {
  const db = await getDb();
  const product = await db.collection('products').findOne({
    ...mongoIdFilter('_id', productId),
    status: 'approved'
  });
  if (!product) {
    throw new ApiError(404, 'Approved product not found', 'PRODUCT_NOT_FOUND');
  }
  if (String(product.sellerId) === userId) {
    throw new ApiError(403, 'You cannot add your own product', 'OWN_PRODUCT');
  }

  const result = await db.collection('user').updateOne(
    mongoIdFilter('_id', userId),
    { $addToSet: { [field]: String(product._id) } }
  );
  if (result.matchedCount === 0) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  return serializeProduct(product);
}

export async function removeShoppingListProduct(
  userId: string,
  field: ShoppingListField,
  productId: string
): Promise<boolean> {
  const users = (await getDb()).collection<UserShoppingLists>('user');
  const update = field === 'cart'
    ? { $pull: { cart: { $in: [productId] } } }
    : { $pull: { wishlist: { $in: [productId] } } };
  const result = await users.updateOne(
    mongoIdFilter('_id', userId),
    update
  );
  if (result.matchedCount === 0) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  return result.modifiedCount > 0;
}
