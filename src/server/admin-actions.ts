'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';

export async function deleteUserAction(formData: FormData) {
  const session = await requireUser();

  const currentUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (currentUser?.role !== 'ADMIN') {
    throw new Error('Bu işlem için yetkiniz yok.');
  }

  const targetUserId = String(formData.get('userId') ?? '').trim();
  if (!targetUserId) {
    return;
  }

  // Yönetici kendi hesabını buradan silemesin
  if (targetUserId === session.user.id) {
    return;
  }

  await db.user.delete({
    where: { id: targetUserId },
  });

  revalidatePath('/admin');
}