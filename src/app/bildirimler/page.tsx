import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { NotificationCenter } from '@/components/notification-center';

export default async function NotificationsPage() {
  const session = await requireUser();
  const reminders = await db.paymentReminder.findMany({
    where: { userId: session.user.id },
    orderBy: [{ readAt: 'asc' }, { notifyAt: 'desc' }],
  });
  return (
    <main id="icerik" className="notifications-page">
      <NotificationCenter
        reminders={reminders.map((reminder) => ({
          id: reminder.id,
          title: reminder.title,
          amount: reminder.amount ? Number(reminder.amount) : null,
          dueDate: reminder.dueDate.toISOString(),
          readAt: reminder.readAt?.toISOString() ?? null,
        }))}
      />
    </main>
  );
}
