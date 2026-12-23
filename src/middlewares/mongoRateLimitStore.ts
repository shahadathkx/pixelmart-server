import { createHash } from 'node:crypto';
import type { Store, Options, ClientRateLimitInfo } from 'express-rate-limit';
import type { Document } from 'mongodb';
import { getDb } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface RateLimitRecord extends Document {
  _id: string;
  totalHits: number;
  expiresAt: Date;
}

export class MongoRateLimitStore implements Store {
  readonly localKeys = false;
  readonly prefix = 'api:';
  private windowMs = 15 * 60 * 1000;

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  private async collection() {
    return (await getDb()).collection<RateLimitRecord>('apiRateLimits');
  }

  private getStorageKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const now = new Date();
    const resetTime = new Date(now.getTime() + this.windowMs);
    const storageKey = this.getStorageKey(key);
    const expired = {
      $lte: [{ $ifNull: ['$expiresAt', new Date(0)] }, now]
    };

    try {
      const record = await (await this.collection()).findOneAndUpdate(
        { _id: storageKey },
        [{
          $set: {
            totalHits: {
              $cond: [
                expired,
                1,
                { $add: [{ $ifNull: ['$totalHits', 0] }, 1] }
              ]
            },
            expiresAt: { $cond: [expired, resetTime, '$expiresAt'] }
          }
        }] as Document[],
        { upsert: true, returnDocument: 'after' }
      );
      if (!record) {
        throw new Error('Rate-limit counter was not returned');
      }
      return { totalHits: record.totalHits, resetTime: record.expiresAt };
    } catch (error) {
      console.error('Persistent API rate-limit store is unavailable');
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(
        503,
        'Request limiting is temporarily unavailable',
        'RATE_LIMIT_STORE_UNAVAILABLE'
      );
    }
  }

  async get(key: string): Promise<ClientRateLimitInfo | undefined> {
    const record = await (await this.collection()).findOne({
      _id: this.getStorageKey(key),
      expiresAt: { $gt: new Date() }
    });
    return record
      ? { totalHits: record.totalHits, resetTime: record.expiresAt }
      : undefined;
  }

  async decrement(key: string): Promise<void> {
    await (await this.collection()).updateOne({
      _id: this.getStorageKey(key),
      expiresAt: { $gt: new Date() },
      totalHits: { $gt: 0 }
    }, { $inc: { totalHits: -1 } });
  }

  async resetKey(key: string): Promise<void> {
    await (await this.collection()).deleteOne({ _id: this.getStorageKey(key) });
  }

  async resetAll(): Promise<void> {
    await (await this.collection()).deleteMany({});
  }
}
