import { z } from 'zod';

export const recommendationQuerySchema = z.object({
  query: z.string().trim().min(3).max(500)
}).strip();

export type RecommendationQuery = z.infer<typeof recommendationQuerySchema>;
