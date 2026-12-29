'use client';

/* eslint-disable no-restricted-syntax -- the page colour comes from the poster at runtime */

import Link from 'next/link';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { EventIcon } from '@/features/event-detail/components/EventIcon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatShortDay } from '@/features/event-detail/event-detail-format';
import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';
import { useEventColour } from '@/features/event-detail/use-event-colour';

import styles from './OrderStep.module.css';
import { TicketBars } from './TicketBars';

import type { BookingEventFixture } from '../types/booking.types';

/** The coloured page behind the order and every payment message. */
export function PaymentPage({
  event,
  standalone,
  quiet = false,
  children,
}: {
  readonly event: BookingEventFixture;
  /** On its own address, which has no navbar, rather than over the event page. */
  readonly standalone: boolean;
  /** Grey, for a payment that didn't work. */
  readonly quiet?: boolean;
  readonly children: ReactNode;
}) {
  const { colour } = useEventColour(
    event.image && event.image !== FALLBACK_IMAGE ? event.image : null,
  );
  return (
    <div
      data-standalone={standalone}
      className={styles['page']}
      style={{ '--event-colour': colour } as CSSProperties}
    >
      <div aria-hidden="true" data-quiet={quiet} className={styles['backdrop']} />
      {children}
    </div>
  );
}

function Stub({ event, what }: { readonly event: BookingEventFixture; readonly what: string }) {
  return (
    <div className={styles['stub']}>
      <div className={styles['stubArt']}>
        <EventPosterArt subject={event} />
      </div>
      <div className={styles['stubFoot']}>
        <div className={styles['stubText']}>
          <span className={styles['stubName']}>{what}</span>
          <span className={styles['stubDay']}>{formatShortDay(event.startsAt)}</span>
        </div>
        <TicketBars width={58} />
      </div>
    </div>
  );
}

function Message({
  event,
  standalone,
  what,
  title,
  text,
  torn = false,
  onBack,
  actions,
  help,
  bar,
}: {
  readonly event: BookingEventFixture;
  readonly standalone: boolean;
  readonly what: string;
  readonly title: string;
  readonly text: ReactNode;
  readonly torn?: boolean;
  readonly onBack?: () => void;
  readonly actions: ReactNode;
  readonly help?: { readonly question: string; readonly answer: ReactNode };
  readonly bar?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <PaymentPage event={event} standalone={standalone} quiet={torn}>
      <section aria-labelledby="payment-heading" className={styles['outcome']}>
        <div className={styles['outcomeHead']}>
          {onBack ? (
            <button
              type="button"
              aria-label="Back to checkout"
              className={styles['round']}
              onClick={onBack}
            >
              <EventIcon name="back" />
            </button>
          ) : null}
          <span>Payment</span>
        </div>
        <div aria-hidden="true" className={styles['ticket']}>
          {torn ? (
            <>
              <div className={styles['tornLeft']}>
                <Stub event={event} what={what} />
              </div>
              <div className={styles['tornRight']}>
                <Stub event={event} what={what} />
              </div>
            </>
          ) : (
            <>
              <div className={styles['tilted']}>
                <Stub event={event} what={what} />
              </div>
              <span className={styles['clock']}>
                <EventIcon name="clock" />
              </span>
            </>
          )}
        </div>
        <div className={styles['outcomeText']}>
          <div role={torn ? 'alert' : 'status'}>
            <h1 id="payment-heading" className={styles['bigTitle']}>
              {title}
            </h1>
            <div className={styles['bigText']}>{text}</div>
          </div>
          <div className={styles['actions']}>
            {actions}
            {help ? (
              <button
                type="button"
                aria-expanded={open}
                className={styles['grey']}
                onClick={() => {
                  setOpen(!open);
                }}
              >
                {help.question}
              </button>
            ) : null}
          </div>
          {open && help ? <div className={styles['help']}>{help.answer}</div> : null}
          {bar ? <div className={styles['bar']}>{bar}</div> : null}
        </div>
      </section>
    </PaymentPage>
  );
}

interface OutcomeProps {
  readonly event: BookingEventFixture;
  readonly standalone: boolean;
  /** What is being bought, such as 2 General entry. */
  readonly what: string;
}

/** The guest closed the payment window, or the bank said no. No money was taken by us. */
export function PaymentFailed({
  reason,
  total,
  onRetry,
  onBack,
  ...ticket
}: OutcomeProps & {
  /** What the bank said, when it said something. */
  readonly reason: string | null;
  readonly total: string;
  readonly onRetry: () => void;
  readonly onBack: () => void;
}) {
  return (
    <Message
      {...ticket}
      torn
      title={reason ? 'Payment didn’t go through' : 'Payment cancelled'}
      text={
        <>
          {reason ? <p>Your bank said: {reason}</p> : null}
          <p>
            Nothing is booked yet. We’ll hold your tickets for a few minutes.
            {reason ? ' If money left your account, your bank will send it back.' : ''}
          </p>
        </>
      }
      onBack={onBack}
      actions={
        <button type="button" className={styles['grey']} onClick={onBack}>
          Back to checkout
        </button>
      }
      help={{
        question: 'What helps?',
        answer: (
          <ul>
            <li>Check the balance and your daily limit.</li>
            <li>Open your UPI app once, then try again.</li>
            <li>Pick a different way to pay in the payment window.</li>
          </ul>
        ),
      }}
      bar={
        <button type="button" className={styles['cta']} onClick={onRetry}>
          <span>Try again</span> <span>{total}</span>
        </button>
      }
    />
  );
}

/** Paid, or maybe paid: the server hasn't said yet. Never offers a second payment. */
export function PaymentChecking({
  checking,
  checked,
  onCheck,
  ...ticket
}: OutcomeProps & {
  readonly checking: boolean;
  /** Asked again at least once without an answer. */
  readonly checked: boolean;
  readonly onCheck: (() => void) | undefined;
}) {
  return (
    <Message
      {...ticket}
      title="Still checking your payment"
      text={
        <>
          <p>
            It isn’t confirmed yet. Please don’t pay again. If it went through, your ticket will be
            in Tickets in a few minutes.
          </p>
          <p className={styles['answer']}>
            {checking
              ? 'Checking your payment…'
              : checked
                ? 'No answer yet. Try again in a minute.'
                : ''}
          </p>
        </>
      }
      actions={
        <Link href="/tickets" className={styles['grey']}>
          Go to Tickets
        </Link>
      }
      help={{
        question: 'What if it failed?',
        answer: (
          <p>
            Then nothing is booked, and your bank sends back any money that left your account. If
            your ticket still isn’t there, <Link href="/help">contact support</Link> with the
            payment number Razorpay gave you.
          </p>
        ),
      }}
      bar={
        onCheck ? (
          <button type="button" disabled={checking} className={styles['cta']} onClick={onCheck}>
            <span className={styles['centred']}>{checking ? 'Checking' : 'Check again'}</span>
          </button>
        ) : null
      }
    />
  );
}

export function PaymentNeedsHelp(ticket: OutcomeProps) {
  return (
    <Message
      {...ticket}
      title="We need to look at this payment"
      text={
        <p>
          We couldn’t match your last payment on our own. Please contact support before you try
          again. We haven’t started a new payment.
        </p>
      }
      actions={
        <Link href="/tickets" className={styles['grey']}>
          Go to Tickets
        </Link>
      }
      bar={
        <Link href="/help" className={styles['cta']}>
          <span className={styles['centred']}>Contact support</span>
        </Link>
      }
    />
  );
}

export function PaymentRefundPending({
  message,
  ...ticket
}: OutcomeProps & { readonly message: string | null }) {
  return (
    <Message
      {...ticket}
      title="Your refund is being checked"
      text={<p>{message ?? 'We have your payment, and the refund isn’t finished yet.'}</p>}
      actions={
        <Link href="/help" className={styles['grey']}>
          Contact support
        </Link>
      }
      bar={
        <Link href="/tickets" className={styles['cta']}>
          <span className={styles['centred']}>Go to Tickets</span>
        </Link>
      }
    />
  );
}
