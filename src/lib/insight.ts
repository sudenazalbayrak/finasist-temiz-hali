import { z } from 'zod';

export const insightCardSchema = z.object({
  kind: z.enum(['KATEGORI', 'DEGISIM', 'ANOMALI', 'ABONELIK', 'VERI']),
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(3).max(220),
  metric: z.string().trim().min(1).max(40),
  recommendation: z.string().trim().min(3).max(220),
  source: z.enum(['YAPAY_ZEKA', 'KURAL']),
});

export type InsightCard = z.infer<typeof insightCardSchema>;

export type InsightTransaction = {
  amount: number;
  date: Date;
  categoryName: string;
};

export type InsightCategory = {
  name: string;
  amount: number;
  count: number;
};

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

export function formatTryKurus(amountKurus: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amountKurus / 100);
}

export function detectAnomalies(transactions: InsightTransaction[]): InsightTransaction[] {
  if (transactions.length < 3) return [];
  const mean = transactions.reduce((sum, item) => sum + item.amount, 0) / transactions.length;
  const variance =
    transactions.reduce((sum, item) => sum + (item.amount - mean) ** 2, 0) / transactions.length;
  const deviation = Math.sqrt(variance);
  if (deviation === 0) return [];
  const threshold = mean + 2 * deviation;
  return transactions.filter((item) => item.amount > threshold);
}

export function generateRuleInsights(input: {
  currentExpense: number;
  previousExpense: number;
  categories: InsightCategory[];
  anomalies: InsightTransaction[];
  hasEnoughData: boolean;
  subscriptions: Array<{ name: string; amount: number }>;
}): InsightCard[] {
  if (!input.hasEnoughData) {
    return [
      pickRandom([
        {
          kind: 'VERI' as const,
          title: 'Henüz yeterli veri yok',
          description: 'Anlamlı bir içgörü oluşturmak için daha fazla gider kaydı gerekiyor.',
          metric: 'Yetersiz veri',
          recommendation: 'Bu hafta yaptığın küçük harcamaları da eklemeye ne dersin?',
          source: 'KURAL' as const,
        },
        {
          kind: 'VERI' as const,
          title: 'Analiz için birkaç kayıt daha',
          description: 'Harcama alışkanlıklarını görebilmem için biraz daha zamana ve veriye ihtiyacım var.',
          metric: 'Yetersiz veri',
          recommendation: 'Son 7 gündeki en sık yaptığın 3 harcamayı ekleyip tekrar dene.',
          source: 'KURAL' as const,
        },
        {
          kind: 'VERI' as const,
          title: 'Başlangıç aşamasındayız',
          description: 'Karşılaştırma yapabilmem için en az bir haftalık gider geçmişi gerekiyor.',
          metric: 'Yetersiz veri',
          recommendation: 'Hangi kategoride daha çok harcama yaptığını düşünüyorsun? Kayıt ekleyerek test et.',
          source: 'KURAL' as const,
        },
      ]),
    ];
  }

  const cards: InsightCard[] = [];
  const topCategory = input.categories[0];
  if (topCategory) {
    cards.push(
      pickRandom([
        {
          kind: 'KATEGORI' as const,
          title: 'En yüksek harcama alanınız',
          description: `${topCategory.name} kategorisi bu dönem en büyük gider alanı görünüyor.`,
          metric: formatTryKurus(topCategory.amount),
          recommendation: 'Bu kategori için kısa bir aylık harcama sınırı belirleyebilir misin?',
          source: 'KURAL' as const,
        },
        {
          kind: 'KATEGORI' as const,
          title: 'Bütçenin lideri belli oldu',
          description: `Toplam harcamalarında en büyük pay ${topCategory.name} kategorisine ait.`,
          metric: formatTryKurus(topCategory.amount),
          recommendation: `Önümüzdeki ay ${topCategory.name} harcamalarını %10 azaltmak mümkün mü?`,
          source: 'KURAL' as const,
        },
        {
          kind: 'KATEGORI' as const,
          title: 'Öne çıkan gider kalemi',
          description: `${topCategory.name} alanında toplam ${topCategory.count} işlemle zirvedesin.`,
          metric: formatTryKurus(topCategory.amount),
          recommendation: 'Bu harcamaların ne kadarı gerçekten zorunluydu, bir göz atmaya ne dersin?',
          source: 'KURAL' as const,
        },
      ]),
    );
  }

  if (input.previousExpense > 0) {
    const change = Math.round(
      ((input.currentExpense - input.previousExpense) / input.previousExpense) * 100,
    );
    cards.push(
      pickRandom([
        {
          kind: 'DEGISIM' as const,
          title: change >= 0 ? 'Harcama değişimi' : 'Harcama azalımı',
          description: `Toplam gideriniz geçen döneme göre %${Math.abs(change)} ${change >= 0 ? 'artmış' : 'azalmış'} görünüyor.`,
          metric: `${change >= 0 ? '+' : '-'}%${Math.abs(change)}`,
          recommendation: 'Dönemlik değişimi takip ederek harcama planını güncellemek ister misin?',
          source: 'KURAL' as const,
        },
        {
          kind: 'DEGISIM' as const,
          title: change >= 0 ? 'Önceki döneme göre artış' : 'Tasarruf yolundasın',
          description: `Bu dönem giderlerinde geçen döneme kıyasla %${Math.abs(change)} ${change >= 0 ? 'yükseliş' : 'düşüş'} var.`,
          metric: `${change >= 0 ? '+' : '-'}%${Math.abs(change)}`,
          recommendation:
            change >= 0
              ? 'Bu artışı tetikleyen ekstra bir harcama oldu mu?'
              : 'Harika gidiyorsun! Bu farkı birikime aktarmayı düşünür müsün?',
          source: 'KURAL' as const,
        },
      ]),
    );
  }

  const anomaly = input.anomalies[0];
  if (anomaly) {
    cards.push(
      pickRandom([
        {
          kind: 'ANOMALI' as const,
          title: 'Olağandışı bir gider',
          description: `${anomaly.categoryName} kategorisindeki bir işlem genel harcamaların belirgin üstünde görünüyor.`,
          metric: formatTryKurus(anomaly.amount),
          recommendation: 'Bu işlem planlı bir harcama mıydı yoksa sürpriz bir gider mi?',
          source: 'KURAL' as const,
        },
        {
          kind: 'ANOMALI' as const,
          title: 'Ortalamanın üzerinde işlem',
          description: `${anomaly.categoryName} alanında alışılmışın dışında yüksek bir harcama tespit edildi.`,
          metric: formatTryKurus(anomaly.amount),
          recommendation: 'İşlemin tutarını ve tarihini kontrol etmek ister misin?',
          source: 'KURAL' as const,
        },
      ]),
    );
  }

  const subscription = input.subscriptions[0];
  if (subscription) {
    cards.push(
      pickRandom([
        {
          kind: 'ABONELIK' as const,
          title: 'Tekrarlanan ödeme',
          description: `${subscription.name} için tekrarlayan bir ödeme görünüyor.`,
          metric: formatTryKurus(subscription.amount),
          recommendation: 'Bu aboneliği bu ay aktif olarak kullandın mı?',
          source: 'KURAL' as const,
        },
        {
          kind: 'ABONELIK' as const,
          title: 'Abonelik kontrol zamanı',
          description: `Düzenli giderlerin arasında ${subscription.name} yer alıyor.`,
          metric: formatTryKurus(subscription.amount),
          recommendation: 'Daha uygun bir plan veya iptal seçeneği olup olmadığını kontrol edebilirsin.',
          source: 'KURAL' as const,
        },
      ]),
    );
  }

  return cards.slice(0, 5);
}

export function validateInsightNumbers(card: InsightCard, allowedMetrics: string[]): boolean {
  return allowedMetrics.includes(card.metric);
}