'use server';

import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { askModel, type AiClient } from '@/server/ai/ask-model';
import { buildCategoryPrompt, CATEGORY_SYSTEM_PROMPT } from '@/server/ai/prompts/category-suggestion';

const suggestionSchema = z.object({
  categoryName: z.string().trim().min(1).max(40),
  confidence: z.enum(['low', 'medium', 'high']),
});

const suggestionInputSchema = z.object({
  description: z.string().trim().max(1000).default(''),
  amount: z.number().int().min(0).max(99_999_999_999).default(0),
  type: z.enum(['GELIR', 'GIDER']).default('GIDER'),
});

const batchInputSchema = z.object({
  transactions: z.array(suggestionInputSchema.extend({
    id: z.string().cuid(),
  })).min(1).max(50),
});

export type CategorySuggestion = {
  categoryId: string | null;
  categoryName: string | null;
  source: 'rule' | 'history' | 'ai' | 'fallback';
  confidence: 'high' | 'medium' | 'low';
};

const resultCache = new Map<string, CategorySuggestion>();

function amountBand(amount: number): 'dusuk' | 'orta' | 'yuksek' {
  if (amount < 100_000) return 'dusuk';
  if (amount < 1_000_000) return 'orta';
  return 'yuksek';
}

function normalizedText(value: string) {
  return value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function ruleCategory(description: string, type: 'GELIR' | 'GIDER', categories: Array<{ id: string; name: string }>) {
  if (type !== 'GIDER') return null;
  const text = normalizedText(description);
  const rules: Array<[string[], string]> = [
    [['migros', 'a101', 'bim', 'şok', 'sok', 'market', 'carrefoursa'], 'Market'],
    [['fatura', 'elektrik', 'su', 'dogalgaz', 'doğalgaz', 'internet', 'telefon'], 'Fatura'],
    [['kira', 'aidat'], 'Kira'],
    [['otobus', 'otobüs', 'metro', 'metrobüs', 'metrobüs', 'taksi', 'uber', 'yakıt', 'yakit'], 'Ulaşım'],
    [['eczane', 'doktor', 'hastane', 'muayene', 'ilac', 'ilaç'], 'Sağlık'],
    [['sinema', 'netflix', 'spotify', 'konser', 'tiyatro', 'eglence', 'eğlence'], 'Eğlence'],
    [['okul', 'kurs', 'kitap', 'egitim', 'eğitim', 'kırtasiye', 'kirtasiye'], 'Eğitim'],
  ];
  for (const [keywords, name] of rules) {
    if (keywords.some((keyword) => text.includes(normalizedText(keyword)))) {
      const match = categories.find((category) => normalizedText(category.name) === normalizedText(name));
      if (match) return { categoryId: match.id, categoryName: match.name, source: 'rule' as const, confidence: 'high' as const };
    }
  }
  return null;
}

function utcDate() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

async function assertAiQuota(userId: string) {
  const date = utcDate();
  const userLimit = Number(process.env.AI_DAILY_USER_LIMIT ?? '20');
  const globalLimit = Number(process.env.AI_DAILY_GLOBAL_LIMIT ?? '200');

  const usage = await db.aiUsage.findUnique({
    where: { userId_date: { userId, date } },
    select: { requests: true },
  });
  if ((usage?.requests ?? 0) >= userLimit) {
    return { ok: false as const, message: 'Günlük öneri kotasına ulaşıldı.' };
  }

  const globalUsage = await db.aiUsage.aggregate({
    where: { date },
    _sum: { requests: true },
  });
  if ((globalUsage._sum.requests ?? 0) >= globalLimit) {
    return { ok: false as const, message: 'Günlük öneri kotasına ulaşıldı.' };
  }

  await db.aiUsage.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, requests: 1, tokens: 0 },
    update: { requests: { increment: 1 } },
  });
  return { ok: true as const };
}

async function suggestOne(
  userId: string,
  input: z.infer<typeof suggestionInputSchema>,
  aiClient?: AiClient,
): Promise<CategorySuggestion> {
  if (!input.description) return { categoryId: null, categoryName: null, source: 'fallback', confidence: 'low' };

  const categories = await db.category.findMany({
    where: { userId, type: input.type, isHidden: false },
    select: { id: true, name: true },
  });
  const byName = new Map(categories.map((category) => [normalizedText(category.name), category]));

  const exactHistory = await db.transaction.findFirst({
    where: {
      userId,
      deletedAt: null,
      type: input.type,
      description: input.description.trim(),
      categoryId: { not: null },
    },
    orderBy: { createdAt: 'desc' },
    select: { category: { select: { id: true, name: true } } },
  });
  if (exactHistory?.category) {
    return {
      categoryId: exactHistory.category.id,
      categoryName: exactHistory.category.name,
      source: 'history',
      confidence: 'high',
    };
  }

  const rule = ruleCategory(input.description, input.type, categories);
  if (rule) return rule;

  const cacheKey = `${userId}:${input.type}:${normalizedText(input.description)}:${amountBand(input.amount)}`;
  const cached = resultCache.get(cacheKey);
  if (cached) return cached;

  const quota = await assertAiQuota(userId);
  if (!quota.ok) return { categoryId: null, categoryName: null, source: 'fallback', confidence: 'low' };

  try {
    const raw = await askModel([
      { role: 'system', content: CATEGORY_SYSTEM_PROMPT },
      {
        role: 'user',
        content: buildCategoryPrompt({
          description: input.description,
          amountBand: amountBand(input.amount),
          type: input.type,
          categories: categories.map((category) => category.name),
        }),
      },
    ], aiClient);
    const parsed = suggestionSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) throw new Error('INVALID_AI_OUTPUT');
    const match = byName.get(normalizedText(parsed.data.categoryName));
    if (!match) throw new Error('INVALID_CATEGORY_OUTPUT');
    const suggestion: CategorySuggestion = {
      categoryId: match.id,
      categoryName: match.name,
      source: 'ai',
      confidence: parsed.data.confidence,
    };
    resultCache.set(cacheKey, suggestion);
    return suggestion;
  } catch {
    const fallback = { categoryId: null, categoryName: null, source: 'fallback' as const, confidence: 'low' as const };
    resultCache.set(cacheKey, fallback);
    return fallback;
  }
}

export async function suggestCategory(input: unknown, aiClient?: AiClient) {
  const session = await requireUser();
  const parsed = suggestionInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: 'Açıklama veya işlem bilgileri geçersiz.', suggestion: null };
  const suggestion = await suggestOne(session.user.id, parsed.data, aiClient);
  return { ok: true as const, suggestion };
}

export async function suggestCategoriesForTransactions(input: unknown, aiClient?: AiClient) {
  const session = await requireUser();
  const parsed = batchInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: 'Toplu kategori bilgileri geçersiz.', suggestions: [] };
  const suggestions = await Promise.all(parsed.data.transactions.map(async (transaction) => ({
    id: transaction.id,
    suggestion: await suggestOne(session.user.id, transaction, aiClient),
  })));
  return { ok: true as const, suggestions };
}
