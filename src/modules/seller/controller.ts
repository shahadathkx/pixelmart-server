import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { createSellerUploadUrl } from './uploadService';
import { MAX_UPLOAD_SIZE_BYTES } from './uploadPolicy';
import { uploadUrlSchema } from './uploadValidation';

export const postUploadUrl: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const parsed = uploadUrlSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid upload request', 'VALIDATION_ERROR');
  }

  const data = await createSellerUploadUrl(req.user.id, parsed.data);
  res.json({
    success: true,
    data: { ...data, maxSizeBytes: MAX_UPLOAD_SIZE_BYTES },
    message: 'Signed upload URL created'
  });
});
