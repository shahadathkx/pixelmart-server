import { rateLimit } from 'express-rate-limit';
import { MongoRateLimitStore } from './mongoRateLimitStore';

export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  store: new MongoRateLimitStore(),
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again later.',
      code: 'RATE_LIMITED'
    });
  }
});
