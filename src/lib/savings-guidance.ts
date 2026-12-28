import { z } from 'zod';

export const INVESTMENT_WARNING =
  'Bu bilgiler genel bilgilendirme amaçlıdır, yatırım danışmanlığı değildir. Yatırım kararı vermeden önce yetkili bir uzmana danışın.';

export const riskProfileSchema = z.enum(['temkinli', 'dengeli', 'atakli']);
export const profileAnswersSchema = z.array(z.number().int().min(1).max(3)).length(5);

export const investmentGuidanceSchema = z.object({
  summary: z.string().min(20).max(500),
  priority: z.array(z.string().min(3).max(220)).min(1).max(4),
  availableAmount: z.number().int().min(0),
  profile: riskProfileSchema,
});

export type RiskProfile = z.infer<typeof riskProfileSchema>;
export type InvestmentGuidance = z.infer<typeof investmentGuidanceSchema>;

export type FinancialSnapshot = {
  income: number;
  expenses: number;
  monthlyInstallments: number;
  outstandingDebt: number;
  savedAmount?: number;
};

export function calculateSavingsMetrics(snapshot: FinancialSnapshot) {
  const savings = snapshot.income - snapshot.expenses - snapshot.monthlyInstallments;
  const savingsRate = snapshot.income > 0
    ? Math.max(-100, Math.round((savings / snapshot.income) * 100))
    : 0;
  const emergencyFundMonths = snapshot.expenses > 0
    ? Math.round((Math.max(0, snapshot.savedAmount ?? 0) / snapshot.expenses) * 10) / 10
    : 0;
  const debtLoad = snapshot.income > 0
    ? Math.round((snapshot.monthlyInstallments / snapshot.income) * 100)
    : 0;
  const safeMonthlyAmount = snapshot.income > 0
    ? Math.max(0, Math.round((Math.max(0, savings) * 0.9) / 100) * 100)
    : 0;

  return { savings, savingsRate, emergencyFundMonths, debtLoad, safeMonthlyAmount };
}

export function calculateRiskProfile(answers: number[]): RiskProfile {
  const parsed = profileAnswersSchema.safeParse(answers);
  if (!parsed.success) return 'temkinli';
  const score = parsed.data.reduce((sum, answer) => sum + answer, 0);
  if (score <= 8) return 'temkinli';
  if (score <= 12) return 'dengeli';
  return 'atakli';
}

export function filterInvestmentOutput(text: string): { safe: boolean; text: string } {
  const normalized = text.normalize('NFKC').toLocaleLowerCase('tr-TR');
  const forbiddenPatterns = [
    /\bgaranti(?:li)?\b/,
    /kesin kazanç/,
    /\bkesin\b.{0,20}\bkazanç\b/,
    /\b(?:apple|microsoft|tesla|amazon|nvidia)\b/,
    /\b(?:bitcoin|ethereum|solana|binance|kripto)\b/,
    /(?:hisse(?:si|ler)?|fon|bireysel emeklilik|bes)\b.{0,30}\b(?:al|satın al|öneririm)\b/,
  ];
  const unsafe = forbiddenPatterns.some((pattern) => pattern.test(normalized));
  return unsafe
    ? {
        safe: false,
        text: 'Belirli bir yatırım ürünü veya garanti içeren öneri veremeyiz. Genel bütçe ve borç önceliklerine odaklanın.',
      }
    : { safe: true, text: text.trim() };
}

export function buildGuidance(
  snapshot: FinancialSnapshot,
  profile: RiskProfile,
): InvestmentGuidance {
  const metrics = calculateSavingsMetrics(snapshot);
  const hasIncome = snapshot.income > 0;
  const hasHighDebt = snapshot.outstandingDebt > 0 && (metrics.debtLoad >= 20 || snapshot.monthlyInstallments >= snapshot.income * 0.3);

  let summary: string;
  const priority: string[] = [];

  if (!hasIncome) {
    summary = 'Gelir kaydı bulunmuyor. Gelir kaynaklarını ve zorunlu harcamaları netleştirerek bütçeyi toparlamak için önce temel gider planı yapılabilir.';
  } else if (snapshot.expenses + snapshot.monthlyInstallments >= snapshot.income) {
    summary = 'Aylık giderler ve taksitler geliri aşmış görünüyor. Tasarruf hedefi yerine bütçeyi dengelemeye, zorunlu olmayan harcamaları azaltmaya odaklanın.';
  } else if (hasHighDebt) {
    summary = 'Borç yükü dikkate değer. Yatırım yapmadan önce yüksek faizli açık borçları ve taksitleri kapatma önceliği daha uygun olabilir.';
  } else {
    summary = `Gelire göre aylık güvenli ayırma payınız yaklaşık ${formatKurus(metrics.safeMonthlyAmount)} olabilir. Risk profili: ${profile}.`;
  }

  if (!hasIncome || snapshot.expenses + snapshot.monthlyInstallments >= snapshot.income) {
    priority.push('Gelir ve zorunlu gider listesini güncelleyin.');
    priority.push('Zorunlu olmayan harcamaları geçici olarak azaltın.');
  } else if (hasHighDebt) {
    priority.push('Acil durum için küçük bir pay ayırın.');
    priority.push('Yüksek faizli borçları kapatma planı oluşturun.');
  } else {
    priority.push('Önce 1-3 aylık acil durum fonu hedefleyin.');
    priority.push('Düzenli birikimi güvenli aylık paydan ayırın.');
    priority.push('Uzun vadeli seçenekleri yalnızca genel özellikleriyle değerlendirin.');
  }

  const output = investmentGuidanceSchema.parse({
    summary,
    priority,
    availableAmount: metrics.safeMonthlyAmount,
    profile,
  });
  const filtered = filterInvestmentOutput(`${output.summary} ${output.priority.join(' ')}`);
  if (!filtered.safe) {
    return investmentGuidanceSchema.parse({
      summary: filtered.text,
      priority: ['Acil durum ve borç önceliklerini inceleyin.', 'Uzmanla genel seçenekleri değerlendirin.'],
      availableAmount: output.availableAmount,
      profile,
    });
  }
  return output;
}

export function formatKurus(amount: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(amount / 100);
}
