import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z
    .string()
    .default('postgresql://pulsofit:pulsofit_dev_secret@localhost:5433/pulsofit'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-pulsofit-access-secret-key-min-32-chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-pulsofit-refresh-secret-key-min-32-chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(30),
  JWT_MOBILE_REFRESH_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(365),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:8081'),
});

export const env = envSchema.parse(process.env);
