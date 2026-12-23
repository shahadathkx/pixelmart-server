import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalPrice = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(0).optional()
);
const optionalRating = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(0).max(5).optional()
);

export const productListQuerySchema = z.object({
  q: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  minPrice: optionalPrice,
  maxPrice: optionalPrice,
  minRating: optionalRating,
  fileType: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(['price_asc', 'price_desc', 'newest', 'best_selling']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).refine(
  ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice
);

export type ProductListQuery = z.infer<typeof productListQuerySchema>;
