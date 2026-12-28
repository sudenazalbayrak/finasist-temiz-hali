import { z } from 'zod';

const secretAtLeast32Bytes = z
  .string()
  .min(32, 'En az 32 karakter olmalıdır.')
  .max(256, 'En fazla 256 karakter olmalıdır.');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'Veritabanı adresi gereklidir.'),
  MIGRATION_DATABASE_URL: z.string().min(1).optional(),
  APP_URL: z.url('Geçerli bir uygulama adresi olmalıdır.'),
  SESSION_SECRET: secretAtLeast32Bytes.optional(),
  TOTP_ENC_KEY: secretAtLeast32Bytes.optional(),
  CRON_SECRET: secretAtLeast32Bytes.optional(),
  RECURRING_TASK_SECRET: secretAtLeast32Bytes.optional(),
  UNSUBSCRIBE_SECRET: secretAtLeast32Bytes.optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().min(1).optional(),
  SMTP_REQUIRE_TLS: z.enum(['true', 'false']).optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_MODEL: z.string().min(1).optional(),
  AI_MOCK_MODE: z.enum(['true', 'false']).optional(),
  AI_DAILY_USER_LIMIT: z.coerce.number().int().positive().default(100),
  AI_DAILY_GLOBAL_LIMIT: z.coerce.number().int().positive().default(500),
});

export type Env = z.infer<typeof envSchema>;

export function getEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Ortam ayarları geçersiz:\n${issues}`);
  }

  if (result.data.NODE_ENV === 'production') {
    const productionSchema = z.object({
      SESSION_SECRET: secretAtLeast32Bytes,
      TOTP_ENC_KEY: secretAtLeast32Bytes,
      CRON_SECRET: secretAtLeast32Bytes,
      RECURRING_TASK_SECRET: secretAtLeast32Bytes,
      UNSUBSCRIBE_SECRET: secretAtLeast32Bytes,
      SMTP_HOST: z.string().min(1),
      SMTP_PORT: z.coerce.number().int().positive().max(65535),
      SMTP_FROM: z.string().min(1),
    });
    const production = productionSchema.safeParse(result.data);

    if (!production.success) {
      const issues = production.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('\n');
      throw new Error(`Üretim ortam ayarları eksik veya geçersiz:\n${issues}`);
    }
  }

  return result.data;
}
