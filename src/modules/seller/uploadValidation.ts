import { z } from 'zod';

export const uploadUrlSchema = z.object({
  fileName: z.string().trim().min(1).max(255).refine((value) => !/[\\/]/.test(value)),
  fileSize: z.coerce.number().int().positive()
}).strip();

export type UploadUrlRequest = z.infer<typeof uploadUrlSchema>;
