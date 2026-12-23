import type { RequestHandler } from 'express';
import { ApiError } from '../../../utils/ApiError';
import { asyncHandler } from '../../../utils/asyncHandler';
import { getUser, listUsers, setUserStatus, updateUserRole } from './service';
import { listUsersQuerySchema, updateUserRoleSchema } from './validation';

function getUserId(id: string | string[]): string {
  if (typeof id !== 'string' || id.length === 0 || id.length > 100) {
    throw new ApiError(400, 'Invalid user ID', 'VALIDATION_ERROR');
  }
  return id;
}

function canonicalUserId(id: string): string {
  return /^[\da-f]{24}$/i.test(id) ? id.toLowerCase() : id;
}

export const getUsers: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = listUsersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid user query', 'VALIDATION_ERROR');
  }

  const data = await listUsers(parsed.data);
  res.json({ success: true, data, message: 'Users retrieved' });
});

export const getUserById: RequestHandler = asyncHandler(async (req, res) => {
  const user = await getUser(getUserId(req.params.id));
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: user, message: 'User retrieved' });
});

export const patchUserRole: RequestHandler = asyncHandler(async (req, res) => {
  const parsed = updateUserRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid user role', 'VALIDATION_ERROR');
  }

  const user = await updateUserRole(getUserId(req.params.id), parsed.data);
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: user, message: 'User role updated' });
});

export const patchBlockUser: RequestHandler = asyncHandler(async (req, res) => {
  const id = getUserId(req.params.id);
  if (req.user && canonicalUserId(req.user.id) === canonicalUserId(id)) {
    throw new ApiError(403, 'You cannot block your own account', 'CANNOT_BLOCK_SELF');
  }

  const user = await setUserStatus(id, 'blocked');
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: user, message: 'User blocked' });
});

export const patchUnblockUser: RequestHandler = asyncHandler(async (req, res) => {
  const user = await setUserStatus(getUserId(req.params.id), 'active');
  if (!user) {
    throw new ApiError(404, 'User not found', 'USER_NOT_FOUND');
  }

  res.json({ success: true, data: user, message: 'User unblocked' });
});
