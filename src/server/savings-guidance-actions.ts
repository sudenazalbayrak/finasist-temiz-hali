'use server';

import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { askModel } from '@/server/ai/ask-model';
import {
  buildGuidance,
  calculateRiskProfile,
  calculateSavingsMetrics,
  filterInvestmentOutput,
  investmentGuidanceSchema,
  INVESTMENT_WARNING,
  profileAnswersSchema,
  riskProfileSchema,
  type RiskProfile,
} from '@/lib/savings-guidance';

const guidanceInputSchema = z.object({
  answers: profileAnswersSchema.optional(),
  profile: riskProfileSchema.optional(),
});

export type SavingsGuidanceView = {
  snapshot: {
    income: number;
    expenses: number;
    monthlyInstallments: number;
    outstandingDebt: number;
    emergencyFund: number;
  };
  metrics: ReturnType<typeof calculateSavingsMetrics>;
  guidance: z.infer<typeof investmentGuidanceSchema>;
  warning: typeof INVESTMENT_WARNING;
  profile: RiskProfile;
};

export async function getSavingsGuidance(input: unknown): Promise<SavingsGuidanceView> {
  const session = await requireUser();
  const parsed = guidanceInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error('Geçersiz risk profili bilgisi.');
  }

  const profile = parsed.data.profile
    ?? calculateRiskProfile(parsed.data.answers ?? [1, 1, 1, 1, 1]);
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  const [income, expenses, debts, goals] = await Promise.all([
    db.transaction.aggregate({
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GELIR',
        date: { gte: monthStart, lt: monthEnd },
      },
      _sum: { amount: true },
    }),
    db.transaction.aggregate({
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GIDER',
        date: { gte: monthStart, lt: monthEnd },
      },
      _sum: { amount: true },
    }),
    db.debt.findMany({
      where: { userId: session.user.id, status: 'ACIK' },
      select: { outstanding: true, monthlyAmount: true },
    }),
    db.savingsGoal.findMany({
      where: { userId: session.user.id },
      select: { savedAmount: true },
    }),
  ]);

  const snapshot = {
    income: income._sum.amount ? Number(income._sum.amount) : 0,
    expenses: expenses._sum.amount ? Number(expenses._sum.amount) : 0,
    monthlyInstallments: debts.reduce((sum, debt) => sum + Number(debt.monthlyAmount), 0),
    outstandingDebt: debts.reduce((sum, debt) => sum + Number(debt.outstanding), 0),
    emergencyFund: goals.reduce((sum, goal) => sum + Number(goal.savedAmount), 0),
  };
  const metrics = calculateSavingsMetrics({
    ...snapshot,
    savedAmount: snapshot.emergencyFund,
  });

  const localGuidance = buildGuidance(
    { ...snapshot, savedAmount: snapshot.emergencyFund },
    profile,
  );

  let guidance = localGuidance;
  try {
    const aiText = await askModel([
      {
        role: 'system',
        content:
          'Yatırım tavsiyesi verme; eğitici, genel bilgi ver; belirli ürün, şirket veya kripto önerme; getiri vaadi verme. Bu bilgiler yatırım danışmanlığı değildir.',
      },
      {
        role: 'user',
        content: `Bu toplulaştırılmış rakamlarla sade Türkçe bir JSON üret: gelir=${snapshot.income}, gider=${snapshot.expenses}, aylık taksit=${snapshot.monthlyInstallments}, açık borç=${snapshot.outstandingDebt}, acil fon=${snapshot.emergencyFund}, profil=${profile}. Şemada summary, priority, availableAmount, profile alanları olacak.`,
      },
    ]);
    const parsedText = JSON.parse(aiText) as unknown;
    const aiGuidance = investmentGuidanceSchema.safeParse(parsedText);
    if (aiGuidance.success) {
      const filteredSummary = filterInvestmentOutput(aiGuidance.data.summary);
      const filteredPriorities = aiGuidance.data.priority.map((item) => filterInvestmentOutput(item));
      if (filteredSummary.safe && filteredPriorities.every((item) => item.safe)) {
        guidance = {
          ...aiGuidance.data,
          profile,
        };
      }
    }
  } catch {
    guidance = localGuidance;
  }

  return {
    snapshot,
    metrics,
    guidance,
    warning: INVESTMENT_WARNING,
    profile,
  };
}
