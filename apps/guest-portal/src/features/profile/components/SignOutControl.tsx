'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

import { logout } from '@c1rcle/auth';

import ui from '@/components/ui/ui.module.css';
import { EventSheet } from '@/features/event-detail/components/EventSheet';

import styles from './Account.module.css';

export function SignOutControl() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const close = useCallback(() => {
    setDialogOpen(false);
  }, []);

  const signOut = () => {
    setPending(true);
    void logout().finally(() => {
      setPending(false);
      setDialogOpen(false);
      router.replace('/login?next=/profile');
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDialogOpen(true);
        }}
        className={styles['white']}
      >
        Log out
      </button>

      {dialogOpen && (
        <EventSheet title="Log out?" onClose={close}>
          <p className={styles['panelText']}>
            Your tickets stay in your account. Log back in to see them.
          </p>
          <button
            type="button"
            aria-label="Yes, log out"
            disabled={pending}
            onClick={signOut}
            className={`${ui['cta'] ?? ''} ${styles['panelMain'] ?? ''}`}
          >
            {pending ? 'Logging out…' : 'Log out'}
          </button>
          <button type="button" onClick={close} className={styles['panelQuiet']}>
            Stay logged in
          </button>
        </EventSheet>
      )}
    </>
  );
}
