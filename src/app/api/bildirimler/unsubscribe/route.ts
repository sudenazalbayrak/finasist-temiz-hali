import { verifyUnsubscribeToken } from '@/server/email';
import { db } from '@/server/db';

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token');
  const userId = token ? verifyUnsubscribeToken(token) : null;
  if (!userId) return new Response('Geçersiz veya süresi dolmuş bağlantı.', { status: 400 });
  await db.user.update({ where: { id: userId }, data: { emailNotifications: false } });
  return new Response(
    '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>FinAsist</title><body style="font-family:Arial;padding:32px;color:#172824"><h1>E-posta bildirimleri kapatıldı</h1><p>Uygulama içi hatırlatmalar açık kalabilir.</p></body></html>',
    { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}
