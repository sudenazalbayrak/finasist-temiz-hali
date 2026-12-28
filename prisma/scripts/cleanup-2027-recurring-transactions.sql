BEGIN;

CREATE TEMP TABLE cleanup_2027_recurring_transactions ON COMMIT DROP AS
SELECT
  t."id",
  t."recurringId",
  MIN(t."date") OVER (PARTITION BY t."recurringId") AS "firstOccurrence"
FROM "Transaction" AS t
WHERE t."date" >= TIMESTAMP '2027-01-01 00:00:00'
  AND t."date" < TIMESTAMP '2028-01-01 00:00:00'
  AND t."recurringId" IS NOT NULL
  AND t."idempotencyKey" LIKE 'recurring:%';

SELECT
  COUNT(*) AS "transactionsToDelete",
  COUNT(DISTINCT "recurringId") AS "rulesToReset"
FROM cleanup_2027_recurring_transactions;

UPDATE "RecurringRule" AS r
SET "nextDate" = c."firstOccurrence",
    "updatedAt" = CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT ON ("recurringId")
    "recurringId",
    "firstOccurrence"
  FROM cleanup_2027_recurring_transactions
  ORDER BY "recurringId", "firstOccurrence"
) AS c
WHERE r."id" = c."recurringId";

DELETE FROM "Transaction" AS t
USING cleanup_2027_recurring_transactions AS c
WHERE t."id" = c."id";

COMMIT;
