import { z } from 'zod';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import type { UpdateProfile } from './validation';

const profileSchema = z.object({
  email: z.string().min(1),
  role: z.enum(['admin', 'seller', 'buyer']),
  status: z.string().min(1),
  name: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  bio: z.string().nullable().optional()
});

export interface MeProfile {
  id: string;
  email: string;
  role: 'admin' | 'seller' | 'buyer';
  status: string;
  name?: string | null;
  image?: string | null;
  phone?: string | null;
  bio?: string | null;
}

const profileProjection = {
  email: 1,
  role: 1,
  status: 1,
  name: 1,
  image: 1,
  phone: 1,
  bio: 1
};

export async function getProfile(id: string): Promise<MeProfile | null> {
  const db = await getDb();
  const user = await db.collection('user').findOne(mongoIdFilter('_id', id), {
    projection: profileProjection
  });

  if (!user) {
    return null;
  }

  const result = profileSchema.safeParse(user);
  if (!result.success) {
    throw new ApiError(500, 'User record is invalid', 'USER_RECORD_INVALID');
  }

  return { id: String(user._id), ...result.data };
}

export async function updateProfile(
  id: string,
  profile: UpdateProfile
): Promise<MeProfile | null> {
  const db = await getDb();
  const result = await db.collection('user').updateOne(mongoIdFilter('_id', id), {
    $set: profile
  });

  if (result.matchedCount === 0) {
    return null;
  }

  return getProfile(id);
}
