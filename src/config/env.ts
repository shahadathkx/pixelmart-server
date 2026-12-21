import 'dotenv/config';
import { z } from 'zod';

const optionalNonEmptyString = z.string().min(1).optional();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().min(1),
  DB_NAME: z.string().min(1),
  CLIENT_URL: z
    .string()
    .url()
    .refine((value) => !value.endsWith('/'), 'CLIENT_URL must not end with a slash'),
  AUTH_JWKS_URL: z.string().url().optional(),
  AUTH_ISSUER: optionalNonEmptyString,
  STRIPE_SECRET_KEY: optionalNonEmptyString,
  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString,
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_KEY: optionalNonEmptyString,
  SUPABASE_BUCKET: optionalNonEmptyString,
  GEMINI_API_KEY: optionalNonEmptyString,
  COMMISSION_RATE: z.coerce.number().min(0).max(1).optional()
});

export const env = envSchema.parse(process.env);
