import { describe, expect, it } from 'vitest';
import {
  INVESTMENT_WARNING,
  buildGuidance,
  calculateRiskProfile,
  calculateSavingsMetrics,
  filterInvestmentOutput,
  investmentGuidanceSchema,
} from './savings-guidance';

describe('savings guidance', () => {
  it('calculates savings, debt load and a conservative safe monthly amount', () => {
    const metrics = calculateSavingsMetrics({
      income: 100_000,
      expenses: 60_000,
      monthlyInstallments: 10_000,
      outstandingDebt: 50_000,
      savedAmount: 120_000,
    });
    expect(metrics.savings).toBe(30_000);
    expect(metrics.savingsRate).toBe(30);
    expect(metrics.debtLoad).toBe(10);
    expect(metrics.emergencyFundMonths).toBe(2);
    expect(metrics.safeMonthlyAmount).toBe(27_000);
  });

  it('returns budget recovery advice when expenses exceed income', () => {
    const guidance = buildGuidance({
      income: 50_000,
      expenses: 60_000,
      monthlyInstallments: 10_000,
      outstandingDebt: 20_000,
    }, 'temkinli');
    expect(guidance.summary).toContain('giderler');
    expect(guidance.availableAmount).toBe(0);
  });

  it('prioritizes debt closure for high debt users', () => {
    const guidance = buildGuidance({
      income: 100_000,
      expenses: 40_000,
      monthlyInstallments: 40_000,
      outstandingDebt: 200_000,
    }, 'dengeli');
    expect(guidance.summary).toContain('Borç yükü');
    expect(guidance.priority.join(' ')).toContain('borç');
  });

  it('maps quiz answers and defaults incomplete answers to cautious', () => {
    expect(calculateRiskProfile([1, 1, 1, 1, 1])).toBe('temkinli');
    expect(calculateRiskProfile([2, 2, 2, 2, 2])).toBe('dengeli');
    expect(calculateRiskProfile([3, 3, 3, 3, 3])).toBe('atakli');
    expect(calculateRiskProfile([2])).toBe('temkinli');
  });

  it('filters guarantee and specific investment recommendations', () => {
    expect(filterInvestmentOutput('Bu hisse kesin kazanç sağlar').safe).toBe(false);
    expect(filterInvestmentOutput('Bu Tesla hisse önerisidir').safe).toBe(false);
    expect(filterInvestmentOutput('Mevduat ve fonların özellikleri hakkında genel bilgi').safe).toBe(true);
  });

  it('validates guidance and keeps warning text available', () => {
    const guidance = buildGuidance({
      income: 80_000,
      expenses: 40_000,
      monthlyInstallments: 10_000,
      outstandingDebt: 0,
      savedAmount: 80_000,
    }, 'dengeli');
    expect(investmentGuidanceSchema.safeParse(guidance).success).toBe(true);
    expect(INVESTMENT_WARNING).toContain('yatırım danışmanlığı değildir');
  });
});
