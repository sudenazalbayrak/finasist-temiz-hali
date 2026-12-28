ALTER TABLE "Category"
ADD COLUMN "isHidden" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Transaction"
ADD COLUMN "idempotencyKey" TEXT,
ADD COLUMN "note" TEXT,
ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Transaction_userId_idempotencyKey_key"
ON "Transaction"("userId", "idempotencyKey");
