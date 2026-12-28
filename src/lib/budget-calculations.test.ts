import { describe, expect, it } from 'vitest';
import {
  getBudgetThreshold,
  getBudgetUsagePercent,
  getGoalProgressPercent,
  getMonthlySavingsAmount,
  getMonthProjection,
} from './budget-calculations';

describe('budget calculations', () => {
  it('calculates thresholds and caps display progress', () => {
    expect(getBudgetUsagePercent(80_00, 100_00)).toBe(80);
    expect(getBudgetThreshold(79)).toBeNull();
    expect(getBudgetThreshold(80)).toBe('DİKKAT');
    expect(getBudgetThreshold(101)).toBe('LİMİT_DOLDU');
  });

  it('handles month projection at the start and end of month', () => {
    expect(getMonthProjection(10_00, new Date('2026-12-01T12:00:00Z'))).toBe(310_00);
    expect(getMonthProjection(310_00, new Date('2026-12-31T12:00:00Z'))).toBe(310_00);
  });

  it('calculates goal progress and monthly allocation', () => {
    expect(getGoalProgressPercent(150_00, 100_00)).toBe(100);
    expect(getMonthlySavingsAmount(30_000_00, 10_000_00, '2027-03-31', new Date('2026-12-20T12:00:00Z'))).toBeGreaterThan(0);
    expect(getMonthlySavingsAmount(30_000_00, 30_000_00, '2027-03-31')).toBe(0);
  });

  it('returns no monthly allocation for past or today target dates', () => {
    expect(getMonthlySavingsAmount(100_00, 0, '2026-12-20', new Date('2026-12-20T12:00:00Z'))).toBe(0);
    expect(getMonthlySavingsAmount(100_00, 0, '2025-01-01', new Date('2026-12-20T12:00:00Z'))).toBe(0);
  });
});
