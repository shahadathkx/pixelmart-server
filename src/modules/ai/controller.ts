import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { recommendProducts } from './service';
import { recommendationQuerySchema } from './validation';

export const postRecommendations: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = recommendationQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Query must be between 3 and 500 characters', 'VALIDATION_ERROR');
  }
  const data = await recommendProducts(parsed.data.query);
  res.json({
    success: true,
    data: { recommendations: data },
    message: 'Recommendations retrieved'
  });
});
