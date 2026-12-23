import { z } from 'zod';

export const listProductsQuerySchema = z.object({
  search: z.string().trim().min(1).max(200).optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'archived']).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  sellerId: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const rejectProductSchema = z.object({
  reason: z.string().trim().min(1).max(2000)
}).strip();

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type RejectProduct = z.infer<typeof rejectProductSchema>;
