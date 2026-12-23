import type { RequestHandler } from 'express';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import type { UserRole } from '../../types/auth';

function requireRole(role: UserRole): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication is required', 'TOKEN_MISSING'));
      return;
    }

    if (req.user.role !== role) {
      next(new ApiError(403, 'Insufficient permissions', 'FORBIDDEN'));
      return;
    }

    next();
  };
}

export const verifyAdmin = requireRole('admin');
export const verifyBuyer = requireRole('buyer');

export const verifySeller: RequestHandler = asyncHandler(async (req, _res, next) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication is required', 'TOKEN_MISSING');
  }

  if (req.user.role !== 'seller') {
    throw new ApiError(403, 'Insufficient permissions', 'FORBIDDEN');
  }

  const application = await (await getDb()).collection('sellerApplications').findOne({
    ...mongoIdFilter('userId', req.user.id),
    status: 'approved'
  });

  if (!application) {
    throw new ApiError(403, 'Seller account is not approved', 'SELLER_NOT_APPROVED');
  }

  next();
});
