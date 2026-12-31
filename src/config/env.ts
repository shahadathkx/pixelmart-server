import 'dotenv/config';
import { z } from 'zod';

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);
const optionalNonEmptyString = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional()
);
const optionalCommissionRate = z.preprocess(
  emptyToUndefined,
  z.coerce.number().min(0).max(1).optional()
);
const clientUrls = z
  .string()
  .transform((value) => value.split(',').map((url) => url.trim().replace(/\/+$/, '')).filter(Boolean))
  .refine(
    (urls) => urls.length > 0 && urls.every((url) => z.string().url().safeParse(url).success),
    'CLIENT_URL must contain valid URLs'
  )
  .transform((urls) => urls[0]);

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().min(1),
  DB_NAME: z.string().min(1),
  CLIENT_URL: clientUrls,
  AUTH_JWKS_URL: z.string().url(),
  AUTH_ISSUER: z.string().min(1),
  STRIPE_SECRET_KEY: optionalNonEmptyString,
  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString,
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_KEY: z.string().min(1),
  SUPABASE_BUCKET: z.string().min(1),
  GEMINI_API_KEY: optionalNonEmptyString,
  COMMISSION_RATE: optionalCommissionRate
});

type Environment = z.infer<typeof envSchema>;

const requiredEnvironmentVariables = [
  'MONGODB_URI',
  'DB_NAME',
  'CLIENT_URL',
  'AUTH_JWKS_URL',
  'AUTH_ISSUER',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'SUPABASE_BUCKET'
] as const;

export class EnvironmentValidationError extends Error {
  constructor(
    readonly kind: 'missing' | 'invalid',
    readonly variables: string[]
  ) {
    super('Environment validation failed');
    this.name = 'EnvironmentValidationError';
  }
}

let validatedEnvironment: Environment | undefined;

export function getEnv(): Environment {
  if (validatedEnvironment) {
    return validatedEnvironment;
  }

  const missingVariables = requiredEnvironmentVariables.filter(
    (name) => !process.env[name]?.trim()
  );
  if (missingVariables.length > 0) {
    throw new EnvironmentValidationError('missing', missingVariables);
  }

  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const invalidVariables = [
      ...new Set(result.error.issues.map((issue) => String(issue.path[0])))
    ];
    throw new EnvironmentValidationError('invalid', invalidVariables);
  }

  validatedEnvironment = result.data;
  return validatedEnvironment;
}

export const env = {
  get PORT() { return getEnv().PORT; },
  get MONGODB_URI() { return getEnv().MONGODB_URI; },
  get DB_NAME() { return getEnv().DB_NAME; },
  get CLIENT_URL() { return getEnv().CLIENT_URL; },
  get AUTH_JWKS_URL() { return getEnv().AUTH_JWKS_URL; },
  get AUTH_ISSUER() { return getEnv().AUTH_ISSUER; },
  get STRIPE_SECRET_KEY() { return getEnv().STRIPE_SECRET_KEY; },
  get STRIPE_WEBHOOK_SECRET() { return getEnv().STRIPE_WEBHOOK_SECRET; },
  get SUPABASE_URL() { return getEnv().SUPABASE_URL; },
  get SUPABASE_SERVICE_KEY() { return getEnv().SUPABASE_SERVICE_KEY; },
  get SUPABASE_BUCKET() { return getEnv().SUPABASE_BUCKET; },
  get GEMINI_API_KEY() { return getEnv().GEMINI_API_KEY; },
  get COMMISSION_RATE() { return getEnv().COMMISSION_RATE; }
};
