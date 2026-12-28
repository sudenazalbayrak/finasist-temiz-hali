'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import {
  requestPasswordResetAction,
  resetPasswordAction,
  type AccountActionState,
} from '@/server/account-actions';

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, {});
  return (
    <form action={formAction} className="auth-form">
      <div className="field">
        <label htmlFor="reset-request-email">E-posta adresi</label>
        <input
          id="reset-request-email"
          className="field-control"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </div>
      {state.message ? <p className="auth-form__notice" role="status">{state.message}</p> : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? 'İstek gönderiliyor…' : 'Sıfırlama bağlantısı gönder'}
      </button>
      <p className="auth-form__footnote">
        <Link href="/giris">Giriş sayfasına dön</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const initialState: AccountActionState = {};
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);
  return (
    <form action={formAction} className="auth-form">
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="reset-new-password">Yeni şifre</label>
        <input
          id="reset-new-password"
          className="field-control"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
        />
        <p className="field__hint">En az 10 karakter kullanın.</p>
        {state.fieldErrors?.password ? (
          <p className="field__error">{state.fieldErrors.password}</p>
        ) : null}
      </div>
      <div className="field">
        <label htmlFor="reset-confirm-password">Yeni şifreyi yeniden yazın</label>
        <input
          id="reset-confirm-password"
          className="field-control"
          name="confirmation"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
        />
      </div>
      {state.message ? <p className="auth-form__message" role="alert">{state.message}</p> : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? 'Şifre kaydediliyor…' : 'Yeni şifreyi kaydet'}
      </button>
    </form>
  );
}
