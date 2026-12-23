import { z } from 'zod';

export const createApplicationSchema = z.object({
  storeName: z.string().trim().min(2).max(100),
  description: z.string().trim().min(20).max(3000)
}).strip();

export const applicationListQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const rejectApplicationSchema = z.object({
  note: z.string().trim().max(1000).nullable().optional()
}).strip();

export type CreateApplication = z.infer<typeof createApplicationSchema>;
export type ApplicationListQuery = z.infer<typeof applicationListQuerySchema>;
export type RejectApplication = z.infer<typeof rejectApplicationSchema>;
