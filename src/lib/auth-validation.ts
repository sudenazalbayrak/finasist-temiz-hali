import { z } from 'zod';
import { isCommonPassword } from '@/lib/password-policy';

export function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('en-US');
}

export const registrationSchema = z.object({
  name: z.string().trim().min(1, 'Adınızı yazın.').max(80, 'Adınız en fazla 80 karakter olabilir.'),
  email: z
    .string()
    .trim()
    .max(254, 'E-posta adresi en fazla 254 karakter olabilir.')
    .email('Geçerli bir e-posta adresi yazın.')
    .transform(normalizeEmail),
  password: z
    .string()
    .min(10, 'Şifreniz en az 10 karakter olmalı.')
    .max(128, 'Şifreniz en fazla 128 karakter olabilir.')
    .refine((value) => !isCommonPassword(value), 'Bu şifre çok sık kullanılıyor. Daha farklı bir şifre seçin.'),
  privacyNoticeRead: z.literal('on', { error: 'Aydınlatma metnini okuduğunuzu onaylayın.' }),
  financialDataConsent: z.boolean(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, 'E-posta adresi en fazla 254 karakter olabilir.')
    .email('Geçerli bir e-posta adresi yazın.')
    .transform(normalizeEmail),
  password: z.string().min(1, 'Şifrenizi yazın.').max(128, 'Şifreniz en fazla 128 karakter olabilir.'),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}
