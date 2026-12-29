'use client';

/* eslint-disable no-restricted-syntax -- how far the tickets fan out depends on how many there are */

import { useEffect, useRef, useState, type CSSProperties } from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';
import { guestMessage } from '@/lib/api/guest-message';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { holderOf } from '../order-view';
import {
  cancelTicketTransferResponseSchema,
  createTicketTransferResponseSchema,
  resendTicketTransferResponseSchema,
} from '../transfer-api';

import { Desk } from './Desk';
import { PassStub, pictureOf } from './PassArt';
import styles from './Tickets.module.css';

import type { UserTicketItem } from '../types/tickets.types';
import type { ReadState } from '../use-managed-ticket';
import type { ManagedTicket } from '@c1rcle/contracts';

type Pending = NonNullable<ManagedTicket['pendingTransfer']>;

const canSend = (ticket: UserTicketItem) =>
  ticket.management?.canTransfer === true && !ticket.management.pendingTransfer;

/** The pass a guest most likely wants to send: the one on screen, else the first spare one. */
export function passToSend(tickets: readonly UserTicketItem[], current: number): number {
  const shown = tickets[current];
  if (current > 0 && shown && canSend(shown)) return current;
  const spare = tickets.findIndex((ticket, index) => index > 0 && canSend(ticket));
  return spare === -1 ? current : spare;
}

const expiry = (value: string) => `${formatEventTime(value)}, ${formatShortDay(value)}`;

function Fan({
  tickets,
  chosen,
  email,
  locked,
  onPick,
}: {
  readonly tickets: readonly UserTicketItem[];
  readonly chosen: number;
  readonly email: string;
  readonly locked: boolean;
  readonly onPick: (index: number) => void;
}) {
  const count = tickets.length;
  const gap = count === 2 ? 116 : 96;
  return (
    <div className={styles['fanScroll']} role="group" aria-label="Which pass">
      <div
        className={styles['fan']}
        style={{ '--fan-width': `${String(166 + (count - 1) * gap)}px` } as CSSProperties}
      >
        {tickets.map((ticket, index) => {
          const on = index === chosen;
          const free = canSend(ticket);
          const named =
            ticket.management?.ownership === 'unassigned' || ticket.custody === 'unassigned'
              ? `Pass ${String(index + 1)}`
              : holderOf(ticket);
          const turn =
            count === 1
              ? -2
              : count === 2
                ? [-4, 4][index]
                : count === 3
                  ? [-4, 0, 4][index]
                  : index % 2
                    ? 2
                    : -2;
          const note = ticket.management?.pendingTransfer
            ? 'Already sent'
            : free || on
              ? ticket.tierName
              : 'Can’t be sent';
          return (
            <button
              key={ticket.id}
              type="button"
              aria-pressed={on}
              aria-disabled={!free || locked}
              aria-label={`Pass ${String(index + 1)}, ${named}, ${note}`}
              className={styles['fanPass']}
              data-dull={!free && !on}
              style={
                {
                  '--fan-x': `${String(index * gap)}px`,
                  '--fan-turn': `${String(turn ?? 0)}deg`,
                  '--fan-text': `${String(index === count - 1 ? 138 : gap - 22)}px`,
                  zIndex: index + 1,
                } as CSSProperties
              }
              onClick={() => {
                if (free && !locked) onPick(index);
              }}
            >
              <span className={styles['fanBody']}>
                <span aria-hidden="true" className={styles['fanArt']}>
                  <EventPosterArt subject={pictureOf(ticket)} />
                </span>
                <span className={styles['fanFoot']}>
                  <span className={styles['fanName']}>{on && email ? email : named}</span>
                  <span className={styles['fanNote']}>{note}</span>
                </span>
              </span>
              {on ? (
                <span aria-hidden="true" className={styles['fanTick']}>
                  <Icon name="tick" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Sends one pass to an email address, and takes it back until it is claimed. The pass stays with
 * its holder until the other person accepts.
 */
export function SendPass({
  tickets,
  index,
  management,
  readState,
  onPick,
  onRetry,
  onBack,
  onChanged,
}: {
  readonly tickets: readonly UserTicketItem[];
  readonly index: number;
  readonly management: ManagedTicket | null;
  readonly readState: ReadState;
  readonly onPick: (index: number) => void;
  readonly onRetry: () => void;
  readonly onBack: () => void;
  readonly onChanged: () => void;
}) {
  const ticket = tickets[index];
  const [email, setEmail] = useState('');
  const [stage, setStage] = useState<'email' | 'review' | 'cancel'>('email');
  /** What this screen just did, until the next read of the pass says the same. */
  const [made, setMade] = useState<{ id: string; pending: Pending | null; email: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** One key per pass and address, so a repeated press can't make two invitations. */
  const request = useRef<{ for: string; key: string } | null>(null);

  // Each step has its own height, so on a phone the next one could open scrolled past its message.
  const step = `${stage} ${made?.pending?.id ?? ''} ${String(made !== null)}`;
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
  }, [step]);

  if (!ticket) return null;
  const recent = made?.id === ticket.id ? made : null;
  const pending = recent ? recent.pending : (management?.pendingTransfer ?? null);
  const to = email.trim();
  const link = pending
    ? `${window.location.origin}/ticket-transfer/${encodeURIComponent(pending.id)}`
    : '';

  const keyFor = (what: string) => {
    if (request.current?.for !== what) request.current = { for: what, key: crypto.randomUUID() };
    return request.current.key;
  };
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await work();
    } catch (caught) {
      setError(guestMessage(caught, 'That didn’t work. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(async () => {
      if (readState !== 'ready' || !management?.canTransfer) return;
      const invitation = await bffClient.post({
        path: `/api/tickets/${encodeURIComponent(management.id)}/transfers`,
        body: { recipientEmail: to },
        headers: { ...csrfHeaders(), 'idempotency-key': keyFor(`${management.id} ${to}`) },
        schema: createTicketTransferResponseSchema,
      });
      if (invitation.status !== 'pending') {
        setError('This invite has already ended. Go back and open the pass again.');
        return;
      }
      request.current = null;
      setMade({ id: management.id, pending: invitation, email: to });
      setEmail('');
      setStage('email');
      onChanged();
    });

  const takeBack = () =>
    run(async () => {
      if (!pending) return;
      const result = await bffClient.post({
        path: `/api/ticket-transfers/${encodeURIComponent(pending.id)}/cancel`,
        body: {},
        headers: csrfHeaders(),
        schema: cancelTicketTransferResponseSchema,
      });
      if (result.transfer.status !== 'cancelled') {
        setError(
          result.transfer.status === 'accepted'
            ? 'It’s too late to take it back. The invite was already accepted.'
            : `The invite can’t be taken back. It is ${result.transfer.status}.`,
        );
        onChanged();
        return;
      }
      setMade({ id: ticket.id, pending: null, email: '' });
      setStage('email');
      setNotice('The pass is yours again.');
      onChanged();
    });

  const resend = () =>
    run(async () => {
      if (!pending) return;
      await bffClient.post({
        path: `/api/ticket-transfers/${encodeURIComponent(pending.id)}/resend`,
        body: {},
        headers: { ...csrfHeaders(), 'idempotency-key': keyFor(`resend ${pending.id}`) },
        schema: resendTicketTransferResponseSchema,
      });
      request.current = null;
      setNotice('We asked for the email to go again. We can’t check that it arrived.');
    });

  const copy = () => {
    setError(null);
    const failed = () => {
      setError('Copying isn’t working here. Press and hold the link instead.');
    };
    if (typeof navigator.clipboard === 'undefined') {
      failed();
      return;
    }
    void navigator.clipboard.writeText(link).then(() => {
      setNotice('Link copied.');
    }, failed);
  };

  const noticeLine = notice ? (
    <p role="status" className={styles['said']}>
      {notice}
    </p>
  ) : null;
  const errorLine = error ? (
    <p role="alert" className={styles['said']}>
      {error}
    </p>
  ) : null;

  if (pending) {
    const frozen = pending.status === 'frozen';
    const sentTo = recent?.email ?? '';
    return (
      <Desk title="Pass sent" onBack={onBack} busy={busy}>
        <div className={styles['centre']}>
          <PassStub
            picture={pictureOf(ticket)}
            name={sentTo === '' ? ticket.tierName : sentTo}
            note="Not claimed yet"
          />
          <h3 className={styles['big']}>
            {stage === 'cancel'
              ? 'Take this pass back?'
              : frozen
                ? 'This invite is on hold'
                : 'Waiting for them to claim it'}
          </h3>
          <p className={styles['words']}>
            {stage === 'cancel'
              ? 'The invite will stop working and the pass stays with you.'
              : frozen
                ? 'Message our team in Help before you send this pass again.'
                : 'The pass stays with you until they accept. Only the person you invited can claim it, by logging in with that email. We can’t check that the email arrived, so send them the link too.'}
          </p>
          {stage === 'cancel' || frozen ? null : (
            <>
              <div className={styles['linkPill']}>
                <a href={link}>{link.replace(/^https?:\/\//, '')}</a>
                <button type="button" className={styles['white']} onClick={copy}>
                  Copy link
                </button>
              </div>
              <p className={styles['small']}>
                They can claim it until {expiry(pending.expiresAt)}.
              </p>
            </>
          )}
          {noticeLine}
          {errorLine}
          <div className={styles['pair']}>
            {stage === 'cancel' ? (
              <>
                <button
                  type="button"
                  className={ui['pill']}
                  disabled={busy}
                  onClick={() => void takeBack()}
                >
                  {busy ? 'Taking it back…' : 'Yes, take it back'}
                </button>
                <button
                  type="button"
                  className={styles['dark']}
                  disabled={busy}
                  onClick={() => {
                    setStage('email');
                  }}
                >
                  Leave it sent
                </button>
              </>
            ) : (
              <>
                <button type="button" className={ui['pill']} disabled={busy} onClick={onBack}>
                  Done
                </button>
                {pending.status === 'pending' && management?.ownership !== 'transferred' ? (
                  <button
                    type="button"
                    className={styles['dark']}
                    disabled={busy}
                    onClick={() => {
                      setNotice(null);
                      setError(null);
                      setStage('cancel');
                    }}
                  >
                    Take it back
                  </button>
                ) : null}
              </>
            )}
          </div>
          {stage === 'cancel' || frozen ? null : (
            <button
              type="button"
              className={styles['textButton']}
              disabled={busy}
              onClick={() => void resend()}
            >
              {busy ? 'Asking…' : 'Send the email again'}
            </button>
          )}
        </div>
      </Desk>
    );
  }

  const blocked = readState === 'ready' && !management?.canTransfer;
  const left = tickets.filter(
    (item) => item.id !== ticket.id && item.management?.canPresent === true,
  ).length;
  return (
    <Desk title="Send a pass" onBack={onBack} busy={busy}>
      <form
        className={styles['send']}
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          setNotice(null);
          if (stage === 'review') void create();
          else setStage('review');
        }}
      >
        {noticeLine}
        <Fan
          tickets={tickets}
          chosen={index}
          email={to}
          locked={busy}
          onPick={(next) => {
            setStage('email');
            setError(null);
            setNotice(null);
            onPick(next);
          }}
        />
        {blocked ? (
          <p role="status" className={styles['said']}>
            {management?.transferUnavailableReason ?? 'This pass can’t be sent.'}
          </p>
        ) : readState === 'failed' ? (
          <div className={styles['said']} role="alert">
            We couldn’t check this pass, so it can’t be sent yet.{' '}
            <button type="button" className={styles['inline']} onClick={onRetry}>
              Try again
            </button>
          </div>
        ) : stage === 'review' ? (
          <div className={styles['review']}>
            <h3 className={styles['mid']}>Is this email right?</h3>
            <p className={styles['email']}>{to}</p>
            <p className={styles['says']}>
              They log in with this email to claim the pass. When they do, your code for it stops
              working. Until then you can take it back.
              {left === 0 && management?.ownership === 'you' ? ' You won’t have a pass left.' : ''}
            </p>
          </div>
        ) : (
          <>
            <label htmlFor="send-email" className={styles['label']}>
              Who’s it for?
            </label>
            <input
              id="send-email"
              type="email"
              autoComplete="off"
              inputMode="email"
              required
              maxLength={254}
              value={email}
              placeholder="Their email"
              className={styles['input']}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
            />
            <p className={styles['says']}>
              Everyone needs their own pass. Their name on it has to match their ID at the door.
            </p>
          </>
        )}
        {errorLine}
        {blocked || readState === 'failed' ? null : (
          <>
            <button
              type="submit"
              className={styles['wideButton']}
              data-ready={to !== ''}
              disabled={busy || readState === 'loading'}
            >
              {readState === 'loading'
                ? 'Checking this pass…'
                : busy
                  ? 'Sending…'
                  : stage === 'review'
                    ? 'Send the pass'
                    : to
                      ? 'Next'
                      : 'Add their email'}
            </button>
            {stage === 'review' ? (
              <button
                type="button"
                className={styles['textButton']}
                disabled={busy}
                onClick={() => {
                  setStage('email');
                  setError(null);
                }}
              >
                Change the email
              </button>
            ) : null}
          </>
        )}
      </form>
    </Desk>
  );
}
