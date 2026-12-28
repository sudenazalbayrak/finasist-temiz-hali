'use client';

import type { FormEvent } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui';
import { logoutAction, logoutAllAction } from '@/server/auth-actions';

export function SessionActions() {
  function confirmLogoutAll(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm('Tüm cihazlardaki oturumlar kapatılacak. Devam edilsin mi?')) {
      event.preventDefault();
    }
  }

  return (
    <div
      className="session-actions"
      style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
    >
      <form action={logoutAction}>
        <Button
          type="submit"
          variant="secondary"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            width: '100%',
            padding: '0.625rem 0.75rem',
            borderRadius: '0.5rem',
            border: '1px solid #cbd5e1',
            backgroundColor: '#f8fafc',
            color: '#0f172a',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <LogOut size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>Bu cihazdan çıkış</span>
        </Button>
      </form>
      <form action={logoutAllAction} onSubmit={confirmLogoutAll}>
        <Button
          type="submit"
          variant="secondary"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            width: '100%',
            padding: '0.625rem 0.75rem',
            borderRadius: '0.5rem',
            border: '1px solid #fca5a5',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            fontSize: '0.875rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <LogOut size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>Tüm cihazlardan çıkış</span>
        </Button>
      </form>
    </div>
  );
}