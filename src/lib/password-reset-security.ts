export type PasswordResetRecord = { expiresAt: Date; usedAt: Date | null };

export function isPasswordResetUsable(record: PasswordResetRecord, now: Date): boolean {
  return record.usedAt === null && record.expiresAt.getTime() > now.getTime();
}

export function getPasswordResetReply(): { message: string } {
  return { message: 'E-posta kayıtlıysa sıfırlama bağlantısını gönderdik.' };
}
