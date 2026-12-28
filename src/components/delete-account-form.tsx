'use client';

import { useActionState } from 'react';
import { deleteAccountAction } from '@/server/account-actions';

export function DeleteAccountForm() {
  const [state, formAction, pending] = useActionState(deleteAccountAction, {});
  return (
    <form action={formAction} className="settings-form">
      <div className="field">
        <label htmlFor="delete-current-password">Mevcut şifre</label>
        <input id="delete-current-password" className="field-control" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
      </div>
      <div className="field">
        <label htmlFor="delete-confirmation">Onaylamak için HESABIMI SIL yazın</label>
        <input id="delete-confirmation" className="field-control" name="confirmation" autoComplete="off" maxLength={32} required />
      </div>
      <p className="settings-warning">
        Bu işlem hesabınızı ve gelir, gider, borç, bütçe ve diğer kayıtlarınızı siler. Silme işlemi geri alınamaz.
      </p>
      {state.message ? <p className="auth-form__message" role="alert">{state.message}</p> : null}
      <button className="button button--danger" type="submit" disabled={pending}>
        {pending ? 'Hesap siliniyor…' : 'Hesabımı ve verilerimi sil'}
      </button>
    </form>
  );
}
