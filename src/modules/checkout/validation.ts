import { z } from 'zod';

export const checkoutSchema = z.object({
  productIds: z.array(z.string().trim().min(1).max(100)).min(1).max(100)
}).strip();

export type CheckoutInput = z.infer<typeof checkoutSchema>;
