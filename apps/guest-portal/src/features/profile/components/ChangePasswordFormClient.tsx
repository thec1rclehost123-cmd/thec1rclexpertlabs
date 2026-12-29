'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState, type SyntheticEvent } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { changePassword } from '@c1rcle/auth';

import ui from '@/components/ui/ui.module.css';
import { EventSheet } from '@/features/event-detail/components/EventSheet';

import account from './Account.module.css';

/** The password row in Settings. The form opens in a panel. */
export function ChangePasswordControl() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  const finish = useCallback(() => {
    setOpen(false);
    setSaved(true);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Change password"
        className={account['line']}
        onClick={() => {
          setSaved(false);
          setOpen(true);
        }}
      >
        <span className={account['words']}>
          <span className={account['key']}>Password</span>
          <span className={account['detail']}>Changing it logs you out everywhere else</span>
          {saved ? (
            <span role="status" className={account['good']}>
              Password changed
            </span>
          ) : null}
        </span>
        <span className={account['action']}>Change</span>
      </button>
      {open ? (
        <EventSheet title="Change password" onClose={close}>
          <ChangePasswordForm onCancel={close} onSaved={finish} />
        </EventSheet>
      ) : null}
    </>
  );
}

function ChangePasswordForm({
  onCancel,
  onSaved,
}: {
  readonly onCancel: () => void;
  readonly onSaved: () => void;
}) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    if (!currentPassword) {
      setError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Your new password needs at least 8 characters.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Pick a new password that’s different from the old one.');
      return;
    }
    if (newPassword !== confirmation) {
      setError('The new passwords don’t match.');
      return;
    }

    setPending(true);
    try {
      await changePassword({ currentPassword, newPassword });
      router.refresh();
      onSaved();
    } catch (caught) {
      setError(
        isApiClientError(caught) && caught.status === 401
          ? 'You’ve been logged out. Log in again to change your password.'
          : isApiClientError(caught) && caught.status === 400
            ? 'Your current password isn’t right.'
            : 'We couldn’t change your password. Try again.',
      );
      setPending(false);
    }
  }

  const fields = [
    ['Current password', 'current-password', currentPassword, setCurrentPassword],
    ['New password', 'new-password', newPassword, setNewPassword],
    ['New password again', 'new-password', confirmation, setConfirmation],
  ] as const;

  return (
    <form noValidate onSubmit={(event) => void submit(event)}>
      <p className={account['panelText']}>This logs you out everywhere else.</p>
      {fields.map(([label, autoComplete, value, setValue]) => (
        <label key={label} className={account['panelField']}>
          {label}
          <input
            type="password"
            autoComplete={autoComplete}
            required
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
            }}
            className={ui['field']}
          />
        </label>
      ))}
      {error ? (
        <p role="alert" className={account['alert']}>
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={`${ui['cta'] ?? ''} ${account['panelMain'] ?? ''}`}
      >
        {pending ? 'Changing…' : 'Change password'}
      </button>
      <button type="button" onClick={onCancel} className={account['panelQuiet']}>
        Cancel
      </button>
    </form>
  );
}
