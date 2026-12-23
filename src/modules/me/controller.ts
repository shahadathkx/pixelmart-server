import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { getProfile, updateProfile } from './service';
import { updateProfileSchema } from './validation';

export const getMe: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }

  const profile = await getProfile(req.user.id);
  if (!profile) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: profile, message: 'Profile retrieved' });
});

export const patchMe: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid profile update', 'VALIDATION_ERROR');
  }
  if (Object.keys(parsed.data).length === 0) {
    throw new ApiError(400, 'At least one profile field is required', 'EMPTY_UPDATE');
  }

  const profile = await updateProfile(req.user.id, parsed.data);
  if (!profile) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: profile, message: 'Profile updated' });
});
