'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';

import {
  socialMutationReceiptSchema,
  socialReportReceiptSchema,
} from '@c1rcle/contracts/guest-social';

import ui from '@/components/ui/ui.module.css';
import { EventSheet } from '@/features/event-detail/components/EventSheet';
import account from '@/features/profile/components/Account.module.css';
import profile from '@/features/profile/components/Profile.module.css';
import { csrfHeaders } from '@/lib/bff/csrf';

import { socialClient } from './social-client';

export function ReportGuestControl({ targetId }: { targetId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState<'harassment' | 'impersonation' | 'safety' | 'other'>(
    'safety',
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const key = useRef<string | null>(null);
  const close = useCallback(() => {
    setOpen(false);
    setMessage('');
  }, []);
  async function submit() {
    if (busy) return;
    if (reason.trim().length < 10) {
      setMessage('Tell us a bit more, at least 10 characters.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      key.current ??= crypto.randomUUID();
      await socialClient.post({
        path: `/api/social/reports/${encodeURIComponent(targetId)}`,
        body: { category, reason: reason.trim() },
        headers: { ...csrfHeaders(), 'idempotency-key': key.current },
        schema: socialReportReceiptSchema,
      });
      setMessage('Report sent. They won’t be told.');
      setOpen(false);
      setReason('');
      key.current = null;
    } catch {
      setMessage('We couldn’t send your report. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={account['soft']}
        onClick={() => {
          setMessage('');
          setOpen(true);
        }}
      >
        Report
      </button>
      {open ? (
        <EventSheet title="Report this person" onClose={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <p className={account['panelText']}>
              Only our team sees this. A report doesn’t ban anyone on its own.
            </p>
            <label className={account['panelField']}>
              What’s wrong?
              <select
                className={ui['field']}
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value as typeof category);
                  key.current = null;
                }}
              >
                <option value="safety">I don’t feel safe</option>
                <option value="harassment">They’re harassing someone</option>
                <option value="impersonation">They’re pretending to be someone else</option>
                <option value="other">Something else</option>
              </select>
            </label>
            <label className={account['panelField']}>
              What happened?
              <textarea
                className={`${ui['field'] ?? ''} ${account['area'] ?? ''}`}
                maxLength={2000}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  key.current = null;
                }}
              />
            </label>
            {message ? (
              <p role="alert" className={account['alert']}>
                {message}
              </p>
            ) : null}
            <button
              disabled={busy}
              type="submit"
              className={`${ui['cta'] ?? ''} ${account['panelMain'] ?? ''}`}
            >
              {busy ? 'Sending…' : 'Send report'}
            </button>
            <button type="button" onClick={close} className={account['panelQuiet']}>
              Cancel
            </button>
          </form>
        </EventSheet>
      ) : message ? (
        <p role="status" className={account['good']}>
          {message}
        </p>
      ) : null}
    </>
  );
}

export function GuestSocialActions({ targetId }: { targetId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function block() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await socialClient.put({
        path: `/api/social/blocks/${encodeURIComponent(targetId)}`,
        body: { blocked: true },
        schema: socialMutationReceiptSchema,
        headers: csrfHeaders(),
      });
      router.push('/profile?view=settings&section=social');
      router.refresh();
    } catch {
      setError('We couldn’t block this person. Try again.');
      setBusy(false);
    }
  }
  return (
    <section aria-label="Block or report">
      <div className={profile['buttons']}>
        <button
          type="button"
          className={account['soft']}
          disabled={busy}
          onClick={() => void block()}
        >
          {busy ? 'Blocking…' : 'Block'}
        </button>
        <ReportGuestControl targetId={targetId} />
      </div>
      <p className={profile['safety']}>
        Blocking hides you from each other on profiles and Who’s going. Tickets stay the same.
      </p>
      {error && (
        <p role="alert" className={account['alert']}>
          {error}
        </p>
      )}
    </section>
  );
}
