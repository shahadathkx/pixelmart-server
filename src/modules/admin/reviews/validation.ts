import { z } from 'zod';

export const adminReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const moderateReviewSchema = z.object({
  moderationReason: z.string().trim().min(1).max(2000)
}).strip();

export type AdminReviewsQuery = z.infer<typeof adminReviewsQuerySchema>;
export type ModerateReview = z.infer<typeof moderateReviewSchema>;
