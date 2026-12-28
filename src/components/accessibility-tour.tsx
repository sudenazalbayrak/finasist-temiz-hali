'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { saveAccessibilityPreferencesAction } from '@/server/account-actions';

type Theme = 'light' | 'dark';
type TextSize = 'normal' | 'large' | 'x-large';

const TOUR_KEY = 'finasist-onboarding-complete';

export function AccessibilityTour({
  initialPreferences,
}: {
  initialPreferences?: { theme: string; textSize: string; highContrast: boolean };
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [theme, setTheme] = useState<Theme>(initialPreferences?.theme === 'dark' ? 'dark' : 'light');
  const [textSize, setTextSize] = useState<TextSize>(
    initialPreferences?.textSize === 'large' || initialPreferences?.textSize === 'x-large'
      ? initialPreferences.textSize
      : 'normal',
  );
  const [highContrast, setHighContrast] = useState(initialPreferences?.highContrast ?? false);

  useEffect(() => {
    if (!localStorage.getItem(TOUR_KEY)) {
      const frame = window.requestAnimationFrame(() => setOpen(true));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function applyPreferences(next: {
    theme?: Theme;
    textSize?: TextSize;
    highContrast?: boolean;
  }) {
    const nextTheme = next.theme ?? theme;
    const nextTextSize = next.textSize ?? textSize;
    const nextHighContrast = next.highContrast ?? highContrast;
    const root = document.documentElement;
    root.dataset.theme = nextTheme;
    root.dataset.textSize = nextTextSize;
    root.dataset.contrast = nextHighContrast ? 'high' : 'normal';
    localStorage.setItem('finasist-theme', nextTheme);
    localStorage.setItem('finasist-text-size', nextTextSize);
    localStorage.setItem('finasist-contrast', nextHighContrast ? 'high' : 'normal');
    void saveAccessibilityPreferencesAction({
      theme: nextTheme,
      textSize: nextTextSize,
      highContrast: nextHighContrast,
    });
  }

  function finish() {
    localStorage.setItem(TOUR_KEY, 'true');
    setOpen(false);
  }

  return (
    <dialog
      ref={dialogRef}
      className="onboarding"
      aria-labelledby="onboarding-title"
      aria-describedby="onboarding-description"
      onCancel={(event) => {
        event.preventDefault();
        finish();
      }}
    >
      <div className="onboarding__progress" aria-label={`Adım ${step + 1} / 3`}>
        <span>{step + 1} / 3</span>
      </div>
      <h2 id="onboarding-title">
        {step === 0 ? 'Yazıyı ve görünümü seçin' : step === 1 ? 'Gelir ve gider ekleme' : 'Ödemelerinizi görün'}
      </h2>
      <div id="onboarding-description" aria-live="polite">
        {step === 0 ? (
          <div className="onboarding__preferences">
            <p>İsterseniz daha kolay okuyun. Bunları istediğiniz zaman değiştirebilirsiniz.</p>
            <label htmlFor="tour-text-size">Yazı boyutu</label>
            <select
              id="tour-text-size"
              value={textSize}
              onChange={(event) => {
                const next = event.currentTarget.value as TextSize;
                setTextSize(next);
                applyPreferences({ textSize: next });
              }}
            >
              <option value="normal">Normal</option>
              <option value="large">Büyük</option>
              <option value="x-large">Çok büyük</option>
            </select>
            <label className="onboarding__check" htmlFor="tour-contrast">
              <input
                id="tour-contrast"
                type="checkbox"
                checked={highContrast}
                onChange={(event) => {
                  setHighContrast(event.currentTarget.checked);
                  applyPreferences({ highContrast: event.currentTarget.checked });
                }}
              />
              Yüksek kontrast
            </label>
            <label htmlFor="tour-theme">Tema</label>
            <select
              id="tour-theme"
              value={theme}
              onChange={(event) => {
                const next = event.currentTarget.value as Theme;
                setTheme(next);
                applyPreferences({ theme: next });
              }}
            >
              <option value="light">Açık</option>
              <option value="dark">Koyu</option>
            </select>
          </div>
        ) : step === 1 ? (
          <p>
            <strong>İşlemler</strong> menüsünde <strong>Ekle</strong> düğmesine basın. Gelir veya gider seçip
            tutarı yazın.
          </p>
        ) : (
          <p>
            <strong>Ödemeler</strong> menüsünden yaklaşan ödemelerinizi, taksitleri ve ödeme günlerini görebilirsiniz.
          </p>
        )}
      </div>
      <div className="onboarding__actions">
        <button type="button" className="button button--secondary" onClick={finish}>
          Turu atla
        </button>
        {step > 0 ? (
          <button type="button" className="button button--secondary" onClick={() => setStep((current) => current - 1)}>
            Geri
          </button>
        ) : null}
        {step < 2 ? (
          <button type="button" className="button" onClick={() => setStep((current) => current + 1)}>
            İleri
          </button>
        ) : (
          <Link className="button" href="/yardim" onClick={finish}>
            Yardım sayfası
          </Link>
        )}
      </div>
      {step === 2 ? (
        <button type="button" className="onboarding__finish" onClick={finish}>
          Kullanmaya başla
        </button>
      ) : null}
    </dialog>
  );
}
