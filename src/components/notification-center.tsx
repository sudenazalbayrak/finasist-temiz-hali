'use client';

import { useTransition } from 'react';
import { Bell, Check } from 'lucide-react';
import { Button, Card, EmptyState, Toast } from '@/components/ui';
import { formatCurrency } from '@/components/currency-input';
import { markReminderRead } from '@/server/payment-actions';
import { useState } from 'react';

type Reminder = { id: string; title: string; amount: number | null; dueDate: string; readAt: string | null };

export function NotificationCenter({ reminders }: { reminders: Reminder[] }) {
  const [items, setItems] = useState(reminders);
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<string | null>(null);

  function read(id: string) {
    startTransition(async () => {
      const result = await markReminderRead(id);
      if (result.ok) setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
      setToast(result.message);
    });
  }

  return (
    <div className="notifications-page__content">
      <header className="page-header"><div><p className="page-eyebrow">Bildirim merkezi</p><h1><Bell size={28} /> Bildirimler</h1></div></header>
      {items.length === 0 ? (
        <Card><EmptyState title="Bildirim yok" description="Ödeme hatırlatmaları burada görünür." /></Card>
      ) : (
        <div className="notification-list">
          {items.map((item) => (
            <Card key={item.id} className={item.readAt ? 'notification-card notification-card--read' : 'notification-card'}>
              <div>
                <strong>{item.title}</strong>
                {item.amount !== null ? <p>{formatCurrency(item.amount)}</p> : null}
                <small>Vade: {new Date(item.dueDate).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' })}</small>
              </div>
              {item.readAt ? <span className="notification-read"><Check size={16} /> Okundu</span> : (
                <Button variant="secondary" onClick={() => read(item.id)} disabled={isPending}>Okundu işaretle</Button>
              )}
            </Card>
          ))}
        </div>
      )}
      {toast ? <Toast message={toast} tone="success" /> : null}
    </div>
  );
}
