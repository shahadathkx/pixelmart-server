import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  image: z.string().url().nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional()
}).strip();

export type UpdateProfile = z.infer<typeof updateProfileSchema>;
