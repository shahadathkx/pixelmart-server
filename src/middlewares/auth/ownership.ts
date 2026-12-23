import type { Request, RequestHandler } from 'express';
import { ApiError } from '../../utils/ApiError';

export type OwnerIdResolver = (req: Request) => string | undefined;

export function requireOwnership(getOwnerId: OwnerIdResolver): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new ApiError(401, 'Authentication is required', 'TOKEN_MISSING'));
      return;
    }

    if (getOwnerId(req) !== req.user.id) {
      next(new ApiError(403, 'Resource is not owned by this user', 'FORBIDDEN'));
      return;
    }

    next();
  };
}
