ALTER TABLE "Session"
ADD COLUMN "absoluteExpiresAt" TIMESTAMP(3);

UPDATE "Session"
SET "absoluteExpiresAt" = "createdAt" + INTERVAL '7 days';

ALTER TABLE "Session"
ALTER COLUMN "absoluteExpiresAt" SET NOT NULL;

CREATE INDEX "Session_absoluteExpiresAt_idx"
ON "Session"("absoluteExpiresAt");

ALTER TABLE "AuditLog"
ALTER COLUMN "userId" DROP NOT NULL;

CREATE TABLE "AuthRateLimit" (
  "id" TEXT NOT NULL,
  "scopeHash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "windowStartedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AuthRateLimit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AuthRateLimit_scopeHash_key"
ON "AuthRateLimit"("scopeHash");

CREATE INDEX "AuthRateLimit_expiresAt_idx"
ON "AuthRateLimit"("expiresAt");
