'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Button, Field, Input } from '@/components/ui';
import { loginAction, type AuthActionState } from '@/server/auth-actions';

const initialState: AuthActionState = {};

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="auth-form">
      {state.message ? (
        <p className="auth-form__message" role="alert">
          {state.message}
        </p>
      ) : null}

      <Field label="E-posta adresi" id="login-email" error={state.fieldErrors?.email}>
        <Input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? 'login-email-error' : undefined}
        />
      </Field>

      <Field label="Şifre" id="login-password" error={state.fieldErrors?.password}>
        <div className="auth-form__password-control">
          <Input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={state.fieldErrors?.password ? 'login-password-error' : undefined}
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
      </Field>

      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      <Button type="submit" disabled={pending}>
        {pending ? 'Giriş yapılıyor…' : 'Giriş yap'}
      </Button>

      <p className="auth-form__footnote">
        Hesabınız yok mu? <Link href="/kayit">Hesap oluşturun</Link>.
      </p>
      <p className="auth-form__footnote">
        <Link href="/sifremi-unuttum">Şifremi unuttum</Link>
      </p>
    </form>
  );
}
