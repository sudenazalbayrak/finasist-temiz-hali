ALTER TABLE "RecurringRule"
ADD COLUMN "categoryId" TEXT;

CREATE INDEX "RecurringRule_categoryId_idx" ON "RecurringRule"("categoryId");

ALTER TABLE "RecurringRule"
ADD CONSTRAINT "RecurringRule_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
