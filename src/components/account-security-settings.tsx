'use client';

import Image from 'next/image';
import { useActionState, useState, useTransition } from 'react';
import {
  beginTwoFactorAction,
  changePasswordAction,
  confirmTwoFactorAction,
  disableTwoFactorAction,
  type AccountActionState,
} from '@/server/account-actions';

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, {});
  return (
    <form action={formAction} className="settings-form">
      <div className="field">
        <label htmlFor="change-current-password">Mevcut şifre</label>
        <input id="change-current-password" className="field-control" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
      </div>
      <div className="field">
        <label htmlFor="change-new-password">Yeni şifre</label>
        <input id="change-new-password" className="field-control" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
        <p className="field__hint">En az 10 karakter kullanın.</p>
      </div>
      <div className="field">
        <label htmlFor="change-confirm-password">Yeni şifreyi yeniden yazın</label>
        <input id="change-confirm-password" className="field-control" name="confirmation" type="password" autoComplete="new-password" minLength={10} maxLength={128} required />
      </div>
      {state.message ? <p className="auth-form__message" role="alert">{state.message}</p> : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? 'Şifre değiştiriliyor…' : 'Şifreyi değiştir'}
      </button>
    </form>
  );
}

export function TwoFactorSettings({
  enabled,
  remainingBackupCodes,
}: {
  enabled: boolean;
  remainingBackupCodes: number;
}) {
  const [setup, setSetup] = useState<AccountActionState['setup']>();
  const [setupMessage, setSetupMessage] = useState('');
  const [beginPending, startBegin] = useTransition();
  const [confirmState, confirmAction, confirmPending] = useActionState(confirmTwoFactorAction, {});
  const [disableState, disableAction, disablePending] = useActionState(disableTwoFactorAction, {});
  const active = enabled || Boolean(confirmState.backupCodes);

  function beginSetup() {
    setSetupMessage('');
    startBegin(() => {
      void beginTwoFactorAction()
        .then((result) => {
          setSetup(result.setup);
          setSetupMessage(result.message ?? '');
        })
        .catch(() => setSetupMessage('Kurulum başlatılamadı. Biraz sonra yeniden deneyin.'));
    });
  }

  return (
    <section className="settings-section" aria-labelledby="two-factor-title">
      <h2 id="two-factor-title">İki adımlı doğrulama</h2>
      <p>
        Girişte şifrenize ek olarak telefonunuzdaki kimlik doğrulama uygulamasından bir kod istenir.
        Bu ayar isteğe bağlıdır.
      </p>
      {active ? (
        <div className="settings-status">
          <p><strong>Durum:</strong> Açık</p>
          <p><strong>Kullanılabilir yedek kod:</strong> {confirmState.backupCodes ? 8 : remainingBackupCodes}</p>
        </div>
      ) : (
        <p><strong>Durum:</strong> Kapalı</p>
      )}

      {!active ? (
        <>
          <button className="button button--secondary" type="button" onClick={beginSetup} disabled={beginPending}>
            {beginPending ? 'Kurulum hazırlanıyor…' : 'İki adımlı doğrulamayı aç'}
          </button>
          {setupMessage ? <p className="field__error" role="alert">{setupMessage}</p> : null}
          {setup ? (
            <div className="totp-setup">
              <h3>1. Uygulamanızı bağlayın</h3>
              <p>Kimlik doğrulama uygulamanızla QR kodunu tarayın. Tarayamıyorsanız anahtarı elle girin.</p>
              <Image
                className="totp-setup__qr"
                src={setup.qrDataUrl}
                alt="İki adımlı doğrulama kurulumu için QR kodu"
                width={288}
                height={288}
                unoptimized
              />
              <p className="totp-setup__key-label">Elle giriş anahtarı</p>
              <code className="totp-setup__key">{setup.manualKey}</code>
              <h3>2. Uygulamadaki kodu doğrulayın</h3>
              <form action={confirmAction} className="settings-form">
                <div className="field">
                  <label htmlFor="totp-confirm-token">Altı haneli doğrulama kodu</label>
                  <input id="totp-confirm-token" className="field-control" name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
                </div>
                {confirmState.message ? <p className="auth-form__message" role="alert">{confirmState.message}</p> : null}
                <button className="button button--primary" type="submit" disabled={confirmPending}>
                  {confirmPending ? 'Kod doğrulanıyor…' : 'Kurulumu doğrula ve aç'}
                </button>
              </form>
            </div>
          ) : null}
        </>
      ) : (
        <>
          {confirmState.backupCodes ? (
            <div className="backup-codes" role="status">
              <h3>Yedek kodlarınızı şimdi kaydedin</h3>
              <p>Her kod yalnızca bir kez kullanılabilir. Bu kodlar daha sonra yeniden gösterilmez.</p>
              <ol>
                {confirmState.backupCodes.map((code) => <li key={code}><code>{code}</code></li>)}
              </ol>
            </div>
          ) : null}
          <form action={disableAction} className="settings-form">
            <h3>İki adımlı doğrulamayı kapat</h3>
            <p>İşlemi onaylamak için mevcut şifrenizi ve uygulama kodunuzu ya da bir yedek kodu girin.</p>
            <div className="field">
              <label htmlFor="totp-disable-password">Mevcut şifre</label>
              <input id="totp-disable-password" className="field-control" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} required />
            </div>
            <div className="field">
              <label htmlFor="totp-disable-token">Doğrulama kodu veya yedek kod</label>
              <input id="totp-disable-token" className="field-control" name="token" autoComplete="one-time-code" maxLength={32} required />
            </div>
            {disableState.message ? <p className="auth-form__message" role="alert">{disableState.message}</p> : null}
            <button className="button button--danger" type="submit" disabled={disablePending}>
              {disablePending ? 'Doğrulanıyor…' : 'İki adımlı doğrulamayı kapat'}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
