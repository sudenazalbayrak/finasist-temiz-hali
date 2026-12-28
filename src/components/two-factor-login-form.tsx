'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { verifyTwoFactorLoginAction } from '@/server/account-actions';

export function TwoFactorLoginForm() {
  const [state, formAction, pending] = useActionState(verifyTwoFactorLoginAction, {});

  return (
    <form action={formAction} className="auth-form">
      <div className="field">
        <label htmlFor="two-factor-token">Doğrulama kodu veya yedek kod</label>
        <input
          className="field-control"
          id="two-factor-token"
          name="token"
          inputMode="text"
          autoComplete="one-time-code"
          maxLength={32}
          required
          aria-describedby="two-factor-help"
        />
        <p id="two-factor-help" className="field__hint">
          Kimlik doğrulama uygulamanızdaki altı haneli kodu ya da daha önce kaydettiğiniz yedek kodlardan birini yazın.
        </p>
      </div>
      {state.message ? <p className="auth-form__message" role="alert">{state.message}</p> : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? 'Kod doğrulanıyor…' : 'Giriş yap'}
      </button>
      <p className="auth-form__footnote">
        <Link href="/giris">Giriş sayfasına dön</Link>
      </p>
    </form>
  );
}
