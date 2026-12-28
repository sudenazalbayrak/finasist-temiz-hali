'use client';

import { useActionState } from 'react';
import { updateProfileAction } from '@/server/account-actions';

export function ProfileForm({
  name,
  email,
  emailNotifications,
}: {
  name: string | null;
  email: string;
  emailNotifications: boolean;
}) {
  const [state, formAction, pending] = useActionState(updateProfileAction, {});

  return (
    <form action={formAction} className="settings-form">
      <div className="field">
        <label htmlFor="profile-name">Adınız</label>
        <input id="profile-name" className="field-control" name="name" maxLength={80} defaultValue={name ?? ''} required />
        {state.fieldErrors?.name ? <p className="field__error">{state.fieldErrors.name}</p> : null}
      </div>
      <div className="field">
        <label htmlFor="profile-email">E-posta adresi</label>
        <input
          id="profile-email"
          className="field-control"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={email}
          required
        />
        <p className="field__hint">E-posta adresinizi değiştirirseniz mevcut şifrenizi de doğrulayın.</p>
        {state.fieldErrors?.email ? <p className="field__error">{state.fieldErrors.email}</p> : null}
      </div>
      <div className="field">
        <label htmlFor="profile-currency">Para birimi</label>
        <select id="profile-currency" className="field-control" name="currency" defaultValue="TRY">
          <option value="TRY">Türk lirası (TRY)</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="profile-current-password">Mevcut şifre</label>
        <input
          id="profile-current-password"
          className="field-control"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          maxLength={128}
        />
      </div>
      <label className="preferences__check">
        <input type="checkbox" name="emailNotifications" defaultChecked={emailNotifications} />
        E-posta bildirimlerini al
      </label>
      {state.message ? (
        <p className={state.message.includes('kaydedildi') ? 'auth-form__notice' : 'auth-form__message'} role="status">
          {state.message}
        </p>
      ) : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? 'Kaydediliyor…' : 'Profil bilgilerini kaydet'}
      </button>
    </form>
  );
}
