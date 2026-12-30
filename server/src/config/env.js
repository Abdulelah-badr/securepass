// Environment configuration, validated at startup (NFR-01.11).
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/securepass'),
  CLIENT_ORIGINS: z.string().default('http://localhost:5173'),
  ANALYSIS_SIGNING_SECRET: z.string().default(''),
  SESSION_TTL_HOURS: z.coerce.number().positive().max(24 * 30).default(12),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  APP_BASE_URL: z.string().url().default('http://localhost:5173'),
  LOGIN_LOCK_THRESHOLD: z.coerce.number().int().min(3).max(20).default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
});

export function loadConfig(env = process.env) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  const c = parsed.data;
  if (c.NODE_ENV === 'production' && c.ANALYSIS_SIGNING_SECRET.length < 32) {
    throw new Error('ANALYSIS_SIGNING_SECRET must be at least 32 characters in production');
  }
  return {
    env: c.NODE_ENV,
    isProduction: c.NODE_ENV === 'production',
    port: c.PORT,
    mongoUri: c.MONGODB_URI,
    clientOrigins: c.CLIENT_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
    signingSecret: c.ANALYSIS_SIGNING_SECRET,
    sessionTtlMs: c.SESSION_TTL_HOURS * 3600 * 1000,
    trustProxy: c.TRUST_PROXY,
    appBaseUrl: c.APP_BASE_URL,
    lockThreshold: c.LOGIN_LOCK_THRESHOLD,
    lockMs: c.LOGIN_LOCK_MINUTES * 60 * 1000,
  };
}
