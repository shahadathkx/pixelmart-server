import { z } from 'zod';

export const listUsersQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  role: z.enum(['admin', 'seller', 'buyer']).optional(),
  status: z.enum(['active', 'blocked']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['admin', 'seller', 'buyer'])
}).strip();

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserRole = z.infer<typeof updateUserRoleSchema>;
