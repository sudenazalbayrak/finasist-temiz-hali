-- Faz 10: Ödeme takvimi ve hatırlatmalar
ALTER TABLE "User"
  ADD COLUMN "inAppNotifications" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "reminderDays" INTEGER[] NOT NULL DEFAULT ARRAY[7,3,1,0],
  ADD COLUMN "quietHoursStart" TEXT,
  ADD COLUMN "quietHoursEnd" TEXT;

ALTER TABLE "PaymentReminder"
  ADD COLUMN "sourceKey" TEXT,
  ADD COLUMN "channel" TEXT NOT NULL DEFAULT 'IN_APP',
  ADD COLUMN "readAt" TIMESTAMP(3),
  ADD COLUMN "emailStatus" TEXT,
  ADD COLUMN "emailAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastError" TEXT;

UPDATE "PaymentReminder"
SET "sourceKey" = 'legacy:' || "id"
WHERE "sourceKey" IS NULL;

ALTER TABLE "PaymentReminder"
  ALTER COLUMN "sourceKey" SET NOT NULL;

CREATE UNIQUE INDEX "PaymentReminder_userId_sourceKey_key"
  ON "PaymentReminder"("userId", "sourceKey");
CREATE INDEX "PaymentReminder_userId_readAt_idx"
  ON "PaymentReminder"("userId", "readAt");
