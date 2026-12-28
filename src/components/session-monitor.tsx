'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import { refreshSessionAction } from '@/server/auth-actions';

const warningTimeMs = 5 * 60 * 1000;
const activityWindowMs = 5 * 60 * 1000;

export function SessionMonitor({ initialExpiresAt }: { initialExpiresAt: number }) {
  const [expiresAt, setExpiresAt] = useState(initialExpiresAt);
  const [now, setNow] = useState(() => Date.now());
  const [pending, setPending] = useState(false);
  const lastActivityAt = useRef(0);

  const extendSession = useCallback(async () => {
    setPending(true);
    try {
      const nextExpiry = await refreshSessionAction();
      if (!nextExpiry) {
        window.location.replace('/giris?oturum=sona-erdi');
        return;
      }
      setExpiresAt(nextExpiry);
      setNow(Date.now());
    } catch {
      window.location.replace('/giris?oturum=sona-erdi');
    } finally {
      setPending(false);
    }
  }, []);

  useEffect(() => {
    if (lastActivityAt.current === 0) lastActivityAt.current = Date.now();
    const markActivity = () => {
      lastActivityAt.current = Date.now();
    };
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) {
        window.location.replace('/giris?oturum=sona-erdi');
      }
    };
    const refreshIfActive = () => {
      const current = Date.now();
      if (
        current - lastActivityAt.current <= activityWindowMs &&
        expiresAt - current <= SESSION_IDLE_MS - warningTimeMs
      ) {
        void extendSession();
      }
    };

    const clock = window.setInterval(tick, 15_000);
    const activityCheck = window.setInterval(refreshIfActive, 60_000);
    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity);
    window.addEventListener('touchstart', markActivity, { passive: true });

    return () => {
      window.clearInterval(clock);
      window.clearInterval(activityCheck);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      window.removeEventListener('touchstart', markActivity);
    };
  }, [expiresAt, extendSession]);

  const remainingMs = Math.max(0, expiresAt - now);
  if (remainingMs > warningTimeMs) return null;

  const minutes = Math.max(1, Math.ceil(remainingMs / 60_000));

  return (
    <aside className="session-notice" aria-live="polite" aria-label="Oturum uyarısı">
      <p>
        Güvenli oturumunuz yaklaşık {minutes} dakika içinde sona erecek. Süresi dolarsa
        kaydedilmemiş bilgileriniz silinebilir.
      </p>
      <Button type="button" variant="secondary" disabled={pending} onClick={() => void extendSession()}>
        {pending ? 'Oturum yenileniyor…' : 'Oturumu uzat'}
      </Button>
    </aside>
  );
}

const SESSION_IDLE_MS = 30 * 60 * 1000;
