import { describe, expect, it } from 'vitest';
import {
  MAX_AMOUNT_CENTS,
  transactionFilterSchema,
  transactionSchema,
} from './transaction-validation';

describe('transactionSchema', () => {
  const valid = {
    idempotencyKey: '0e4f4555-8a6d-4d32-9dfd-35c2467c9b7e',
    amount: 25000,
    type: 'GIDER' as const,
    categoryId: 'ckz1234567890123456789012',
    date: '2026-12-20',
    description: 'Market',
    note: '',
  };

  it('accepts the minimum and maximum currency values', () => {
    expect(transactionSchema.safeParse({ ...valid, amount: 1 }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...valid, amount: MAX_AMOUNT_CENTS }).success).toBe(true);
  });

  it('rejects invalid, zero, negative and oversized amounts', () => {
    for (const amount of [0, -1, MAX_AMOUNT_CENTS + 1]) {
      expect(transactionSchema.safeParse({ ...valid, amount }).success).toBe(false);
    }
  });

  it('requires a valid idempotency key for new transactions', () => {
    expect(transactionSchema.safeParse({ ...valid, idempotencyKey: undefined }).success).toBe(
      false,
    );
    expect(transactionSchema.safeParse({ ...valid, idempotencyKey: 'not-a-uuid' }).success).toBe(
      false,
    );
  });

  it('rejects invalid dates and overly long descriptions', () => {
    expect(transactionSchema.safeParse({ ...valid, date: '2026-02-30' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, description: 'x'.repeat(1001) }).success).toBe(
      false,
    );
  });

  it('rejects reversed custom date and amount ranges', () => {
    expect(
      transactionFilterSchema.safeParse({
        period: 'custom',
        from: '2026-12-31',
        to: '2026-12-01',
      }).success,
    ).toBe(false);
    expect(
      transactionFilterSchema.safeParse({
        period: 'all',
        minAmount: 50000,
        maxAmount: 1000,
      }).success,
    ).toBe(false);
  });

  it('accepts Turkish characters in search text', () => {
    expect(
      transactionFilterSchema.safeParse({
        period: 'all',
        type: 'GIDER',
        search: 'İşık Şirketi ığı',
      }).success,
    ).toBe(true);
  });
});
