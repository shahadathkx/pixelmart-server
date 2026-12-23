import type { RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  approveApplication,
  createApplication,
  listApplications,
  rejectApplication
} from './service';
import {
  applicationListQuerySchema,
  createApplicationSchema,
  rejectApplicationSchema
} from './validation';

function getApplicationId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid application ID', 'VALIDATION_ERROR');
  }
  return id;
}

export const postApplication: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid seller application', 'VALIDATION_ERROR');
  }

  const application = await createApplication(req.user.id, parsed.data);
  res.status(201).json({
    success: true,
    data: application,
    message: 'Seller application submitted'
  });
});

export const getMyApplications: RequestHandler = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }
  const parsed = applicationListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid application query', 'VALIDATION_ERROR');
  }

  const data = await listApplications(parsed.data, req.user.id);
  res.json({ success: true, data, message: 'Seller applications retrieved' });
});

export const getApplications: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = applicationListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid application query', 'VALIDATION_ERROR');
  }

  const data = await listApplications(parsed.data);
  res.json({ success: true, data, message: 'Seller applications retrieved' });
});

export const patchApproveApplication: RequestHandler = asyncHandler(async (req, res) => {
  const application = await approveApplication(getApplicationId(req.params.id));
  res.json({ success: true, data: application, message: 'Seller application approved' });
});

export const patchRejectApplication: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = rejectApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid rejection note', 'VALIDATION_ERROR');
  }

  const application = await rejectApplication(getApplicationId(req.params.id), parsed.data);
  res.json({ success: true, data: application, message: 'Seller application rejected' });
});
