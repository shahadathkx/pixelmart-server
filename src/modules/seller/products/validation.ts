import { z } from 'zod';

const productFields = {
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().min(1).max(10000),
  category: z.string().trim().min(1).max(100),
  tags: z.array(z.string().trim().min(1).max(50)).max(30),
  fileType: z.string().trim().min(1).max(50),
  price: z.coerce.number().finite().min(0),
  discountPrice: z.coerce.number().finite().min(0).optional(),
  fileKey: z.string().trim().min(1).max(500),
  previews: z.array(z.string().url()).max(20).optional()
};

export const createSellerProductSchema = z.object({
  ...productFields,
  tags: productFields.tags.default([])
}).strip().refine(
  ({ discountPrice, price }) => discountPrice === undefined || discountPrice <= price
);

export const updateSellerProductSchema = z.object({
  name: productFields.name.optional(),
  description: productFields.description.optional(),
  category: productFields.category.optional(),
  tags: productFields.tags.optional(),
  fileType: productFields.fileType.optional(),
  price: productFields.price.optional(),
  discountPrice: z.coerce.number().finite().min(0).nullable().optional(),
  fileKey: productFields.fileKey.optional(),
  previews: productFields.previews
}).strip().refine(
  (value) => Object.keys(value).length > 0
);

export const sellerProductListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export type CreateSellerProduct = z.infer<typeof createSellerProductSchema>;
export type UpdateSellerProduct = z.infer<typeof updateSellerProductSchema>;
