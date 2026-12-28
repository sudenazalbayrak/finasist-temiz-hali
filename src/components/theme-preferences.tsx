'use client';

import { useEffect, useState, useTransition } from 'react';
import { saveAccessibilityPreferencesAction } from '@/server/account-actions';

type Theme = 'light' | 'dark';
type TextSize = 'normal' | 'large' | 'x-large';

export function ThemePreferences({
  initialPreferences,
  id = 'preferences-title',
}: {
  initialPreferences?: { theme: string; textSize: string; highContrast: boolean };
  id?: string;
}) {
  const headingId = id + '-heading';
  const [theme, setTheme] = useState<Theme>(initialPreferences?.theme === 'dark' ? 'dark' : 'light');
  const [textSize, setTextSize] = useState<TextSize>(
    initialPreferences?.textSize === 'large' || initialPreferences?.textSize === 'x-large'
      ? initialPreferences.textSize
      : 'normal',
  );
  const [highContrast, setHighContrast] = useState(initialPreferences?.highContrast ?? false);
  const [saveError, setSaveError] = useState('');
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (initialPreferences) return;
    const savedTheme = localStorage.getItem('finasist-theme');
  const savedTextSize = localStorage.getItem('finasist-text-size');
    const savedContrast = localStorage.getItem('finasist-contrast');

    if (savedTheme === 'dark' || savedTheme === 'light') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(savedTheme);
    }
    if (savedTextSize === 'normal' || savedTextSize === 'large' || savedTextSize === 'x-large') {
      setTextSize(savedTextSize);
    }
    if (savedContrast === 'high' || savedContrast === 'normal') {
      setHighContrast(savedContrast === 'high');
    }
  }, [initialPreferences]);

  function applyPreferences(next: { theme: Theme; textSize: TextSize; highContrast: boolean }) {
    const root = document.documentElement;
    root.dataset.theme = next.theme;
    root.dataset.textSize = next.textSize;
    root.dataset.contrast = next.highContrast ? 'high' : 'normal';
    localStorage.setItem('finasist-theme', next.theme);
    localStorage.setItem('finasist-text-size', next.textSize);
    localStorage.setItem('finasist-contrast', next.highContrast ? 'high' : 'normal');
  }

  function savePreferences(next: { theme: Theme; textSize: TextSize; highContrast: boolean }) {
    applyPreferences(next);
    setSaveError('');
    startTransition(() => {
      void saveAccessibilityPreferencesAction(next)
        .then((saved) => {
          if (!saved) setSaveError('Ayarlar bu cihazda uygulandı ancak hesaba kaydedilemedi.');
        })
        .catch(() => setSaveError('Ayarlar bu cihazda uygulandı ancak hesaba kaydedilemedi.'));
    });
  }

  function saveTheme(nextTheme: Theme) {
    setTheme(nextTheme);
    savePreferences({ theme: nextTheme, textSize, highContrast });
  }

  function saveTextSize(nextSize: TextSize) {
    setTextSize(nextSize);
    savePreferences({ theme, textSize: nextSize, highContrast });
  }

  function saveContrast(enabled: boolean) {
    setHighContrast(enabled);
    savePreferences({ theme, textSize, highContrast: enabled });
  }

  return (
    <section className="preferences" aria-labelledby={headingId}>
      <h2 id={headingId} className="preferences__title">
        Görünüm
      </h2>
      {saveError ? <p role="alert" className="field__error">{saveError}</p> : null}
      <div className="preferences__group">
        <label htmlFor="theme-select">Tema</label>
        <select
          id="theme-select"
          value={theme}
          disabled={pending}
          onChange={(event) => saveTheme(event.currentTarget.value as Theme)}
        >
          <option value="light">Açık</option>
          <option value="dark">Koyu</option>
        </select>
      </div>
      <div className="preferences__group">
        <label htmlFor="text-size-select">Yazı boyutu</label>
        <select
          id="text-size-select"
          value={textSize}
          disabled={pending}
          onChange={(event) => saveTextSize(event.currentTarget.value as TextSize)}
        >
          <option value="normal">Normal</option>
          <option value="large">Büyük</option>
          <option value="x-large">Çok büyük</option>
        </select>
      </div>
      <label className="preferences__check">
        <input
          type="checkbox"
          checked={highContrast}
          disabled={pending}
          onChange={(event) => saveContrast(event.currentTarget.checked)}
        />
        Yüksek kontrast
      </label>
    </section>
  );
}