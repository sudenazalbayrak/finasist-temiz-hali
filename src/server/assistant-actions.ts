'use server';

import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';

export type ChatView = {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
};

export async function getChatHistory(): Promise<ChatView[]> {
  const session = await requireUser();
  const records = await db.chatMessage.findMany({
    where: { userId: session.user.id, role: { in: ['USER', 'ASSISTANT'] } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return records.reverse().map((record) => ({
    id: record.id,
    role: record.role as 'USER' | 'ASSISTANT',
    content: record.content,
    createdAt: record.createdAt.toISOString(),
  }));
}

export async function clearChatHistory(): Promise<{ ok: boolean; message: string }> {
  const session = await requireUser();
  await db.$transaction([
    db.chatMessage.deleteMany({ where: { userId: session.user.id } }),
    db.chatRequest.deleteMany({ where: { userId: session.user.id } }),
  ]);
  return { ok: true, message: 'Sohbet geçmişi temizlendi.' };
}

export async function deleteChatMessage(input: unknown): Promise<{ ok: boolean; message: string }> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Geçersiz mesaj.' };
  const deleted = await db.chatMessage.deleteMany({
    where: { id: parsed.data, userId: session.user.id },
  });
  return deleted.count === 1
    ? { ok: true, message: 'Mesaj silindi.' }
    : { ok: false, message: 'Mesaj bulunamadı.' };
}
