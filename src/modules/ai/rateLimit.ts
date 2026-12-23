import { createHash } from 'node:crypto';
import type { RequestHandler } from 'express';
import { MongoServerError, type Collection } from 'mongodb';
import { getDb } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';

const RATE_LIMIT = 10;
const WINDOW_MS = 60_000;

interface RateLimitBucket {
  _id: string;
  count: number;
}

export const aiRecommendationRateLimit: RequestHandler = asyncHandler(async (req, res, next) => {
  const identity = req.user?.id ?? req.ip ?? 'unknown';
  const identityHash = createHash('sha256').update(identity).digest('hex');
  const now = Date.now();
  const window = Math.floor(now / WINDOW_MS);
  const bucketId = `${identityHash}:${window}`;
  let buckets: Collection<RateLimitBucket> | null = null;
  let bucket: RateLimitBucket | null;
  try {
    buckets = (await getDb()).collection<RateLimitBucket>('aiRateLimits');
    bucket = await buckets.findOneAndUpdate(
      { _id: bucketId },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt: new Date((window + 2) * WINDOW_MS) }
      },
      { upsert: true, returnDocument: 'after' }
    );
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000 && buckets) {
      try {
        bucket = await buckets.findOneAndUpdate(
          { _id: bucketId },
          { $inc: { count: 1 } },
          { returnDocument: 'after' }
        );
      } catch {
        console.error('AI rate-limit storage is unavailable');
        throw new ApiError(
          503,
          'Recommendations are temporarily unavailable',
          'AI_RATE_LIMIT_UNAVAILABLE'
        );
      }
    } else {
      console.error('AI rate-limit storage is unavailable');
      throw new ApiError(
        503,
        'Recommendations are temporarily unavailable',
        'AI_RATE_LIMIT_UNAVAILABLE'
      );
    }
  }

  if (!bucket) {
    throw new ApiError(503, 'Recommendations are temporarily unavailable', 'AI_RATE_LIMIT_UNAVAILABLE');
  }
  if (bucket.count > RATE_LIMIT) {
    res.set('Retry-After', String(Math.ceil(((window + 1) * WINDOW_MS - now) / 1000)));
    throw new ApiError(429, 'Too many recommendation requests. Please try again shortly.', 'AI_RATE_LIMITED');
  }
  next();
});
