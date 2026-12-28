import { z } from 'zod';

export const debtTypeSchema = z.enum([
  'KREDI_KARTI',
  'TUKETICI_KREDISI',
  'TAKSITLI_ALISVERIS',
  'KISISEL_BORC',
  'DIGER',
]);

export const debtSchema = z
  .object({
    id: z.string().cuid().optional(),
    idempotencyKey: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(80),
    type: debtTypeSchema,
    creditor: z.string().trim().max(80).optional().or(z.literal('')),
    principal: z.number().int().min(1).max(1_000_000_000),
    installmentCount: z.number().int().min(1).max(120),
    monthlyAmount: z.number().int().min(0).max(1_000_000_000),
    firstDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    interestRate: z.number().min(0).max(1000).optional(),
    note: z.string().trim().max(500).optional().or(z.literal('')),
    restructuringNote: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .refine((value) => Boolean(value.id) || Boolean(value.idempotencyKey), {
    message: 'İşlem anahtarı gerekli.',
    path: ['idempotencyKey'],
  });
