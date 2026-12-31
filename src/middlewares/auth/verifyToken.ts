import { z } from 'zod';
import { env } from '../../config/env';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { mongoIdFilter } from '../../utils/mongoIdFilter';
import type { RequestHandler } from 'express';

const josePromise = import('jose');
type JoseModule = Awaited<typeof josePromise>;
type RemoteJWKSet = ReturnType<JoseModule['createRemoteJWKSet']>;
let remoteJwksPromise: Promise<RemoteJWKSet> | undefined;

function getRemoteJwks() {
  if (!remoteJwksPromise) {
    remoteJwksPromise = josePromise.then(({ createRemoteJWKSet }) =>
      createRemoteJWKSet(new URL(env.AUTH_JWKS_URL)));
  }
  return remoteJwksPromise;
}

const databaseUserSchema = z.object({
  email: z.string().min(1),
  role: z.enum(['admin', 'seller', 'buyer']),
  status: z.string().min(1)
});

export const requireBearerToken: RequestHandler = (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization || !/^Bearer(?:\s|$)/i.test(authorization)) {
    next(new ApiError(401, 'Bearer token is required', 'TOKEN_MISSING'));
    return;
  }
  next();
};

export const verifyToken: RequestHandler = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization || !/^Bearer(?:\s|$)/i.test(authorization)) {
    throw new ApiError(401, 'Bearer token is required', 'TOKEN_MISSING');
  }

  const token = authorization.replace(/^Bearer\s+/i, '').trim();
  if (!token || /\s/.test(token)) {
    throw new ApiError(401, 'Bearer token is invalid', 'TOKEN_INVALID');
  }

  let subject: string;
  try {
    const [{ jwtVerify }, remoteJwks] = await Promise.all([josePromise, getRemoteJwks()]);
    const { payload } = await jwtVerify(token, remoteJwks, {
      issuer: env.AUTH_ISSUER
    });
    if (typeof payload.sub !== 'string' || !payload.sub) {
      throw new ApiError(401, 'Bearer token is invalid', 'TOKEN_INVALID');
    }
    subject = payload.sub;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const { errors } = await josePromise;
    if (error instanceof errors.JWTExpired) {
      throw new ApiError(401, 'Bearer token has expired', 'TOKEN_EXPIRED');
    }
    throw new ApiError(401, 'Bearer token is invalid', 'TOKEN_INVALID');
  }

  const user = await (await getDb())
    .collection('user')
    .findOne(mongoIdFilter('_id', subject));

  if (!user) {
    throw new ApiError(401, 'User for this token was not found', 'USER_NOT_FOUND');
  }

  const databaseFields = databaseUserSchema.safeParse(user);
  if (!databaseFields.success) {
    throw new ApiError(500, 'User record is invalid', 'USER_RECORD_INVALID');
  }

  if (databaseFields.data.status === 'blocked') {
    throw new ApiError(403, 'Account is blocked', 'ACCOUNT_BLOCKED');
  }

  req.user = {
    id: String(user._id),
    email: databaseFields.data.email,
    role: databaseFields.data.role,
    status: databaseFields.data.status
  };
  next();
});
