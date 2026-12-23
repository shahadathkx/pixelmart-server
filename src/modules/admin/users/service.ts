import { z } from 'zod';
import type { Document } from 'mongodb';
import { getDb, getMongoClient } from '../../../config/database';
import { env } from '../../../config/env';
import { ApiError } from '../../../utils/ApiError';
import { mongoIdFilter } from '../../../utils/mongoIdFilter';
import { createPagination, type Pagination } from '../../../utils/pagination';
import type { ListUsersQuery, UpdateUserRole } from './validation';

const userSchema = z.object({
  email: z.string().min(1),
  name: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  role: z.enum(['admin', 'seller', 'buyer']),
  status: z.string().min(1),
  createdAt: z.date().optional(),
  phone: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  sellerProfile: z.object({
    storeName: z.string(),
    description: z.string()
  }).optional()
});

export interface AdminUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role: 'admin' | 'seller' | 'buyer';
  status: string;
  createdAt?: Date;
  phone?: string | null;
  bio?: string | null;
  sellerProfile?: { storeName: string; description: string };
}

interface AdminMutationLock extends Document {
  _id: string;
  version?: number;
}

function serializeUser(document: Document): AdminUser {
  const parsed = userSchema.safeParse(document);
  if (!parsed.success) {
    throw new ApiError(500, 'User record is invalid', 'USER_RECORD_INVALID');
  }

  return { id: String(document._id), ...parsed.data };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listUsers(query: ListUsersQuery): Promise<{
  items: AdminUser[];
  pagination: Pagination;
}> {
  const filter: Document = {};
  if (query.role) {
    filter.role = query.role;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search) {
    const search = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: search }, { email: search }];
  }

  const collection = (await getDb()).collection('user');
  const projection = {
    email: 1,
    name: 1,
    image: 1,
    role: 1,
    status: 1,
    createdAt: 1
  };
  const [documents, total] = await Promise.all([
    collection.find(filter, { projection })
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .toArray(),
    collection.countDocuments(filter)
  ]);

  return {
    items: documents.map(serializeUser),
    pagination: createPagination(total, query.page, query.limit)
  };
}

export async function getUser(id: string): Promise<AdminUser | null> {
  const user = await (await getDb()).collection('user').findOne(
    mongoIdFilter('_id', id),
    {
      projection: {
        email: 1,
        name: 1,
        image: 1,
        role: 1,
        status: 1,
        createdAt: 1,
        phone: 1,
        bio: 1,
        sellerProfile: 1
      }
    }
  );
  return user ? serializeUser(user) : null;
}

export async function updateUserRole(
  id: string,
  input: UpdateUserRole
): Promise<AdminUser | null> {
  return updateAdministrativeUser(id, { role: input.role });
}

export async function setUserStatus(
  id: string,
  status: 'active' | 'blocked'
): Promise<AdminUser | null> {
  return updateAdministrativeUser(id, { status });
}

async function updateAdministrativeUser(
  id: string,
  changes: { role?: AdminUser['role']; status?: 'active' | 'blocked' }
): Promise<AdminUser | null> {
  const client = await getMongoClient();
  const db = client.db(env.DB_NAME);
  const session = client.startSession();
  const filter = mongoIdFilter('_id', id);
  let updatedUser: Document | null = null;

  try {
    await session.withTransaction(async () => {
      await db.collection<AdminMutationLock>('adminMutationLocks').updateOne(
        { _id: 'active-admin-count' },
        { $inc: { version: 1 } },
        { upsert: true, session }
      );

      const users = db.collection('user');
      const current = await users.findOne(filter, { session });
      if (!current) {
        return;
      }

      const activeAdmin = current.role === 'admin' && current.status !== 'blocked';
      const removesActiveAdmin = activeAdmin && (
        (changes.role !== undefined && changes.role !== 'admin') ||
        changes.status === 'blocked'
      );
      if (removesActiveAdmin) {
        const activeAdminCount = await users.countDocuments(
          { role: 'admin', status: { $ne: 'blocked' } },
          { session }
        );
        if (activeAdminCount <= 1) {
          throw new ApiError(
            409,
            'The last active admin cannot be blocked or demoted',
            'LAST_ACTIVE_ADMIN'
          );
        }
      }

      await users.updateOne(
        filter,
        { $set: { ...changes, updatedAt: new Date() } },
        { session }
      );
      updatedUser = await users.findOne(filter, { session });
    });
  } finally {
    await session.endSession();
  }

  return updatedUser ? serializeUser(updatedUser) : null;
}
