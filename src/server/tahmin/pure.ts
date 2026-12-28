export type AyliVeri = {
  month: string;
  income: number;
  expense: number;
};

export type TahminAraligi = {
  best: number;
  likely: number;
  worst: number;
};

export type RiskSeviye = 'Dusuk' | 'Orta' | 'Yuksek';

export type RiskSonucu = {
  level: RiskSeviye;
  reasons: string[];
};

export function trimlenmisOrtalama(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.length < 3) return values.reduce((sum, value) => sum + value, 0) / values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.slice(1, -1);
  return middle.reduce((sum, value) => sum + value, 0) / middle.length;
}

export function hesaplaGelirTahmini(input: {
  monthlyData: AyliVeri[];
  regularIncome: number;
}): TahminAraligi {
  const irregularValues = input.monthlyData
    .map((item) => Math.max(0, item.income - input.regularIncome))
    .filter((value) => value > 0);
  const irregularAverage = trimlenmisOrtalama(irregularValues);
  const likely = input.regularIncome + irregularAverage;
  return {
    best: Math.round(likely * 1.1),
    likely: Math.round(likely),
    worst: Math.round(likely * 0.9),
  };
}

export function hesaplaGiderTahmini(input: {
  monthlyData: AyliVeri[];
  knownFixedExpenses: number;
}): TahminAraligi {
  const variableValues = input.monthlyData.map((item) =>
    Math.max(0, item.expense - input.knownFixedExpenses),
  );
  const variableAverage = trimlenmisOrtalama(variableValues);
  const likely = variableAverage + input.knownFixedExpenses;
  return {
    best: Math.round(likely * 0.9),
    likely: Math.round(likely),
    worst: Math.round(likely * 1.1),
  };
}

export function hesaplaAySonuBakiyesi(input: {
  currentBalance: number;
  income: TahminAraligi;
  expense: TahminAraligi;
  upcomingPayments: number;
}) {
  return {
    best: input.currentBalance + input.income.best - input.expense.best - input.upcomingPayments,
    likely: input.currentBalance + input.income.likely - input.expense.likely - input.upcomingPayments,
    worst: input.currentBalance + input.income.worst - input.expense.worst - input.upcomingPayments,
  };
}

export function borcYukuSeviyesi(monthlyInstallments: number, monthlyIncome: number): {
  level: RiskSeviye;
  ratio: number;
  reason: string;
} {
  if (monthlyIncome <= 0) {
    const level: RiskSeviye = monthlyInstallments > 0 ? 'Yuksek' : 'Dusuk';
    return {
      level,
      ratio: 0,
      reason: monthlyInstallments > 0
        ? 'Aylık gelirin henüz kaydı yok; taksit yükü hesaplanamıyor.'
        : 'Gelir kaydı yok ve taksit yükü bulunmuyor.',
    };
  }
  const ratio = monthlyInstallments / monthlyIncome;
  if (ratio > 0.5) {
    return {
      level: 'Yuksek',
      ratio,
      reason: `Aylık taksitlerin gelirine oranı %${Math.round(ratio * 100)}; %50 sınırının üzerinde.`,
    };
  }
  if (ratio >= 0.3) {
    return {
      level: 'Orta',
      ratio,
      reason: `Aylık taksitlerin gelirine oranı %${Math.round(ratio * 100)}; orta düzeyde.`,
    };
  }
  return {
    level: 'Dusuk',
    ratio,
    reason: `Aylık taksitlerin gelirine oranı %${Math.round(ratio * 100)}; düşük düzeyde.`,
  };
}

export function acilDurumFonuAy(monthlyExpense: number, savings: number): number | null {
  if (monthlyExpense <= 0) return null;
  return savings / monthlyExpense;
}

export function riskAnalizi(input: {
  debtLevel: RiskSeviye;
  debtReason: string;
  endingBalanceLikely: number;
  emergencyMonths: number | null;
  concentratedPayment: boolean;
  concentratedPaymentReason: string;
}): RiskSonucu {
  const reasons: string[] = [];
  let level: RiskSeviye = 'Dusuk';
  if (input.debtLevel === 'Yuksek') level = 'Yuksek';
  if (input.debtLevel === 'Orta' && level !== 'Yuksek') level = 'Orta';
  if (input.debtLevel !== 'Dusuk') reasons.push(input.debtReason);

  if (input.endingBalanceLikely < 0) {
    level = 'Yuksek';
    reasons.push('Olası ay sonu bakiyesi sıfırın altına düşebilir.');
  } else if (input.endingBalanceLikely === 0) {
    level = level === 'Yuksek' ? 'Yuksek' : 'Orta';
    reasons.push('Olası ay sonu bakiyesi sıfıra çok yakın.');
  }

  if (input.emergencyMonths !== null && input.emergencyMonths < 3) {
    if (level !== 'Yuksek') level = 'Orta';
    reasons.push(`Acil durum fonunuz yaklaşık ${input.emergencyMonths.toFixed(1)} aylık gideri karşılıyor.`);
  }

  if (input.concentratedPayment) {
    if (level === 'Dusuk') level = 'Orta';
    reasons.push(input.concentratedPaymentReason);
  }

  if (reasons.length === 0) {
    reasons.push('Mevcut verilerde belirgin bir finansal risk görünmüyor.');
  }

  return { level, reasons };
}
