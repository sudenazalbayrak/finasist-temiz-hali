ALTER TABLE "Debt" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "Budget" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "SavingsGoal" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "RecurringRule" ADD COLUMN "idempotencyKey" TEXT;
ALTER TABLE "ChatMessage" ADD COLUMN "idempotencyKey" TEXT;

CREATE UNIQUE INDEX "Debt_userId_idempotencyKey_key"
ON "Debt"("userId", "idempotencyKey");

CREATE UNIQUE INDEX "Budget_userId_idempotencyKey_key"
ON "Budget"("userId", "idempotencyKey");

CREATE UNIQUE INDEX "SavingsGoal_userId_idempotencyKey_key"
ON "SavingsGoal"("userId", "idempotencyKey");

CREATE UNIQUE INDEX "RecurringRule_userId_idempotencyKey_key"
ON "RecurringRule"("userId", "idempotencyKey");

CREATE UNIQUE INDEX "ChatMessage_userId_idempotencyKey_key"
ON "ChatMessage"("userId", "idempotencyKey");

CREATE TYPE "ChatRequestStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE "ChatRequest" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "answer" TEXT,
  "status" "ChatRequestStatus" NOT NULL DEFAULT 'PROCESSING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ChatRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ChatRequest_userId_idempotencyKey_key"
ON "ChatRequest"("userId", "idempotencyKey");

CREATE INDEX "ChatRequest_userId_createdAt_idx"
ON "ChatRequest"("userId", "createdAt");

ALTER TABLE "ChatRequest"
ADD CONSTRAINT "ChatRequest_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ChatUsage" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "requests" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ChatUsage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ChatUsage_userId_date_key"
ON "ChatUsage"("userId", "date");

ALTER TABLE "ChatUsage"
ADD CONSTRAINT "ChatUsage_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
