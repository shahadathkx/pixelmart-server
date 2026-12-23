import { z } from 'zod';

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
};

export const adminOrdersQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().min(1).max(200).optional(),
  status: z.enum(['pending', 'paid', 'failed']).optional()
});

export const adminPaymentsQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().min(1).max(200).optional(),
  status: z.enum(['pending', 'paid', 'failed']).optional()
});

export type AdminOrdersQuery = z.infer<typeof adminOrdersQuerySchema>;
export type AdminPaymentsQuery = z.infer<typeof adminPaymentsQuerySchema>;
