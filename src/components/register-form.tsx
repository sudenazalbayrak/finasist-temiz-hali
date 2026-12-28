'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Button, Field, Input } from '@/components/ui';
import { getPasswordStrength } from '@/lib/password-policy';
import { registerAction, type AuthActionState } from '@/server/auth-actions';

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [noticeRead, setNoticeRead] = useState(false);
  const [financialDataConsent, setFinancialDataConsent] = useState(false);
  const strength = getPasswordStrength(password);

  return (
    <form action={formAction} className="auth-form">
      {state.message ? (
        <p className="auth-form__message" role="alert">
          {state.message}
        </p>
      ) : null}

      <Field label="Adınız" id="register-name" error={state.fieldErrors?.name}>
        <Input
          id="register-name"
          name="name"
          autoComplete="name"
          maxLength={80}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.name)}
          aria-describedby={state.fieldErrors?.name ? 'register-name-error' : undefined}
        />
      </Field>

      <Field label="E-posta adresi" id="register-email" error={state.fieldErrors?.email}>
        <Input
          id="register-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? 'register-email-error' : undefined}
        />
      </Field>

      <Field
        label="Şifre"
        id="register-password"
        error={state.fieldErrors?.password}
        hint="En az 10 karakter kullanın. Kolay tahmin edilen şifrelerden kaçının."
      >
        <div className="auth-form__password-control">
          <Input
            id="register-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={`register-password-hint${state.fieldErrors?.password ? ' register-password-error' : ''} password-strength`}
          />
          <Button
            type="button"
            variant="secondary"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
          </Button>
        </div>
        <p className={`auth-form__strength auth-form__strength--${strength}`} id="password-strength" role="status">
          Şifre gücü: {strength}
        </p>
      </Field>

      <div className="auth-form__consents">
        <label className="auth-form__check" htmlFor="privacy-notice-read">
          <input
            id="privacy-notice-read"
            name="privacyNoticeRead"
            type="checkbox"
            value="on"
            checked={noticeRead}
            onChange={(event) => setNoticeRead(event.target.checked)}
            aria-invalid={Boolean(state.fieldErrors?.privacyNoticeRead)}
            aria-describedby={state.fieldErrors?.privacyNoticeRead ? 'privacy-notice-error' : undefined}
            required
          />
          <span>
            <Link href="/gizlilik#aydinlatma" target="_blank" rel="noopener noreferrer">
              Aydınlatma metnini
            </Link>{' '}
            okudum ve anladım.
          </span>
        </label>
        {state.fieldErrors?.privacyNoticeRead ? (
          <p id="privacy-notice-error" className="field__error" role="alert">
            {state.fieldErrors.privacyNoticeRead}
          </p>
        ) : null}

        <label className="auth-form__check" htmlFor="financial-data-consent">
          <input
            id="financial-data-consent"
            name="financialDataConsent"
            type="checkbox"
            value="on"
            checked={financialDataConsent}
            onChange={(event) => setFinancialDataConsent(event.target.checked)}
          />
          <span>
            <Link href="/gizlilik#acik-riza" target="_blank" rel="noopener noreferrer">
              Açık rıza metninde
            </Link>{' '}
            açıklanan finansal verilerimin uygulama içi özet ve öneriler için işlenmesini kabul ediyorum. Bu
            seçim isteğe bağlıdır.
          </span>
        </label>
      </div>

      <Button type="submit" disabled={pending}>
        {pending ? 'Hesabınız oluşturuluyor…' : 'Hesap oluştur'}
      </Button>

      <p className="auth-form__footnote">
        Zaten hesabınız var mı? <Link href="/giris">Giriş yapın</Link>.
      </p>
    </form>
  );
}
