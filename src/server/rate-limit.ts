import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '@/generated/prisma/client';
import { db } from '@/server/db';

export function hashRateLimitScope(scope: string, identity: string): string {
  return createHash('sha256').update(`${scope}\0${identity}`).digest('hex');
}

export async function reserveRateLimitAttempt({
  scope,
  identity,
  limit,
  windowMs,
}: {
  scope: string;
  identity: string;
  limit: number;
  windowMs: number;
}): Promise<boolean> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const expiresAt = new Date(now.getTime() + Math.max(windowMs * 2, 24 * 60 * 60 * 1000));
  const scopeHash = hashRateLimitScope(scope, identity);

  const rows = await db.$queryRaw<{ attempts: number }[]>(Prisma.sql`
    INSERT INTO "AuthRateLimit" (
      "id", "scopeHash", "attempts", "windowStartedAt", "expiresAt", "createdAt", "updatedAt"
    )
    VALUES (${randomUUID()}, ${scopeHash}, 1, ${now}, ${expiresAt}, ${now}, ${now})
    ON CONFLICT ("scopeHash") DO UPDATE SET
      "attempts" = CASE
        WHEN "AuthRateLimit"."windowStartedAt" <= ${cutoff} THEN 1
        WHEN "AuthRateLimit"."attempts" > ${limit} THEN "AuthRateLimit"."attempts"
        ELSE "AuthRateLimit"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "AuthRateLimit"."windowStartedAt" <= ${cutoff} THEN ${now}
        ELSE "AuthRateLimit"."windowStartedAt"
      END,
      "expiresAt" = CASE
        WHEN "AuthRateLimit"."windowStartedAt" <= ${cutoff} THEN ${expiresAt}
        ELSE "AuthRateLimit"."expiresAt"
      END,
      "updatedAt" = ${now}
    RETURNING "attempts"
  `);

  if (rows[0]?.attempts === 1 && Math.random() < 0.01) {
    await db.authRateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
  }

  return (rows[0]?.attempts ?? limit + 1) <= limit;
}
