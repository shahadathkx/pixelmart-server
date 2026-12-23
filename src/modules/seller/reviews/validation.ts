import { z } from 'zod';

export const sellerReviewsQuerySchema = z.object({
  productId: z.string().trim().min(1).max(100).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type SellerReviewsQuery = z.infer<typeof sellerReviewsQuerySchema>;
