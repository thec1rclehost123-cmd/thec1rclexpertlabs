'use client';

import { useState } from 'react';
import { z } from 'zod';

import { orderDtoSchema } from '@c1rcle/contracts';

import ui from '@/components/ui/ui.module.css';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { Desk } from './Desk';
import styles from './Tickets.module.css';

/** Gives up a free spot. It happens at once on the server, so it always asks first. */
export function RsvpCancellation({
  orderId,
  onBack,
  onCancelled,
}: {
  readonly orderId: string;
  readonly onBack: () => void;
  readonly onCancelled: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [done, setDone] = useState(false);

  async function cancel() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await bffClient.post({
        path: `/api/rsvp/${encodeURIComponent(orderId)}/cancel`,
        body: {},
        headers: csrfHeaders(),
        schema: z.object({ order: orderDtoSchema }),
      });
      setDone(true);
      onCancelled();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Desk title="Give up my spot" onBack={onBack} busy={busy}>
      <div className={styles['box']}>
        {done ? (
          <p role="status" className={styles['boxTitle']}>
            Your spot is free again.
          </p>
        ) : (
          <>
            <h3 className={styles['boxTitle']}>Can’t make it?</h3>
            <p className={styles['boxText']}>
              Someone else gets your spot, and your QR code stops working. You can’t undo this.
            </p>
          </>
        )}
      </div>
      {error ? (
        <p role="alert" className={styles['said']}>
          That didn’t work. You still have your spot. Try again.
        </p>
      ) : null}
      {done ? null : (
        <div className={styles['pair']}>
          <button
            type="button"
            className={ui['pill']}
            disabled={busy}
            onClick={() => {
              void cancel();
            }}
          >
            {busy ? 'Giving it up…' : 'Yes, give it up'}
          </button>
          <button type="button" className={styles['dark']} disabled={busy} onClick={onBack}>
            Keep my spot
          </button>
        </div>
      )}
    </Desk>
  );
}
