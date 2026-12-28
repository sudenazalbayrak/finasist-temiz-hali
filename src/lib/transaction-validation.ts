import { z } from 'zod';

export const MAX_AMOUNT_CENTS = 99_999_999_999;

export const transactionSchema = z
  .object({
    id: z.string().cuid().optional(),
    idempotencyKey: z.string().uuid().optional(),
    amount: z
      .number()
      .int('Tutar kuruş cinsinden tam sayı olmalıdır.')
      .min(1, 'Tutar en az 0,01 ₺ olmalıdır.')
      .max(MAX_AMOUNT_CENTS, 'Tutar 999.999.999,99 ₺ sınırını aşamaz.'),
    type: z.enum(['GELIR', 'GIDER']),
    categoryId: z.string().cuid(),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Geçerli bir tarih seçin.')
      .refine((value) => {
        const date = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
      }, 'Geçerli bir tarih seçin.'),
    description: z
      .string()
      .trim()
      .max(1000, 'Açıklama en fazla 1.000 karakter olabilir.')
      .optional()
      .default(''),
    note: z
      .string()
      .trim()
      .max(1000, 'Not en fazla 1.000 karakter olabilir.')
      .optional()
      .default(''),
  })
  .refine((value) => Boolean(value.id) || Boolean(value.idempotencyKey), {
    message: 'İşlem anahtarı gerekli.',
    path: ['idempotencyKey'],
  });

export const categorySchema = z.object({
  id: z.string().cuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Kategori adı gerekli.')
    .max(40, 'Kategori adı en fazla 40 karakter olabilir.'),
  type: z.enum(['GELIR', 'GIDER']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Geçerli bir renk seçin.'),
  icon: z.string().trim().min(1).max(40),
});

export const transactionFilterSchema = z
  .object({
    period: z.enum(['all', 'today', 'week', 'month', 'year', 'custom']).default('all'),
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    type: z.enum(['all', 'GELIR', 'GIDER']).default('all'),
    categoryId: z.string().cuid().optional(),
    minAmount: z.number().int().min(0).optional(),
    maxAmount: z.number().int().min(0).optional(),
    search: z.string().trim().max(100).optional(),
    cursor: z.string().cuid().optional(),
  })
  .refine(
    (value) => {
      if (value.from && value.to && value.from > value.to) return false;
      if (
        value.minAmount !== undefined &&
        value.maxAmount !== undefined &&
        value.minAmount > value.maxAmount
      )
        return false;
      return true;
    },
    { message: 'Tarih veya tutar aralığı ters sırada.' },
  );

export const recurringRuleSchema = z
  .object({
    id: z.string().cuid().optional(),
    name: z
      .string()
      .trim()
      .min(1, 'İşlem adı gerekli.')
      .max(100, 'Ad en fazla 100 karakter olabilir.'),
    amount: z
      .number()
      .int('Tutar kuruş cinsinden tam sayı olmalıdır.')
      .min(1, 'Tutar en az 0,01 ₺ olmalıdır.')
      .max(MAX_AMOUNT_CENTS),
    type: z.enum(['GELIR', 'GIDER']),
    categoryId: z.string().cuid(),
    frequency: z.enum(['GUNLUK', 'HAFTALIK', 'AYLIK', 'YILLIK']),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal('')),
    idempotencyKey: z.string().uuid().optional(),
  })
  .refine((value) => Boolean(value.id) || Boolean(value.idempotencyKey), {
    message: 'İşlem anahtarı gerekli.',
    path: ['idempotencyKey'],
  })
  .refine((value) => !value.endDate || value.endDate >= value.startDate, {
    message: 'Bitiş tarihi başlangıç tarihinden önce olamaz.',
  });
