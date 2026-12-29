'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatShortDay } from '@/features/event-detail/event-detail-format';

import styles from './Confirmation.module.css';
import order from './OrderStep.module.css';
import { PaymentPage } from './PaymentScreens';
import { TicketBars } from './TicketBars';

import type { OrderStatusPresentation } from '../status-presentation';
import type { BookingConfirmationFixture, BookingEventFixture } from '../types/booking.types';

/** Every booking that isn't simply ready: still checking, refunded, cancelled, failed. */
export function BookingOutcome({
  confirmation,
  event,
  status,
  eventPath,
  children,
}: {
  readonly confirmation: BookingConfirmationFixture;
  readonly event: BookingEventFixture;
  readonly status: OrderStatusPresentation;
  readonly eventPath: string | null;
  readonly children: ReactNode;
}) {
  const over = status.tone === 'neutral' || status.tone === 'danger';
  const stub = (
    <div className={order['stub']}>
      <div className={order['stubArt']}>
        <EventPosterArt subject={event} />
      </div>
      <div className={order['stubFoot']}>
        <div className={order['stubText']}>
          <span className={order['stubName']}>
            {confirmation.quantity} {confirmation.tierName}
          </span>
          {event.startsAt ? (
            <span className={order['stubDay']}>{formatShortDay(event.startsAt)}</span>
          ) : null}
        </div>
        <TicketBars width={58} />
      </div>
    </div>
  );
  return (
    <PaymentPage event={event} standalone={false} quiet={over}>
      <section
        aria-labelledby="outcome-heading"
        className={`${order['outcome'] ?? ''} ${styles['outcome'] ?? ''}`}
      >
        <div aria-hidden="true" className={order['ticket']}>
          {over ? (
            <>
              <div className={order['tornLeft']}>{stub}</div>
              <div className={order['tornRight']}>{stub}</div>
            </>
          ) : (
            <>
              <div className={order['tilted']}>{stub}</div>
              {status.next === 'check' ? (
                <span className={order['clock']}>
                  <Icon name="clock" />
                </span>
              ) : null}
            </>
          )}
        </div>
        <div className={`${order['outcomeText'] ?? ''} ${styles['outcomeText'] ?? ''}`}>
          <h1 id="outcome-heading" className={order['bigTitle']}>
            {status.heading}
          </h1>
          <div role="status" className={order['bigText']}>
            <p>{status.text}</p>
          </div>
          {event.detailsAvailable === false ? null : (
            <p className={styles['night']}>{event.title}</p>
          )}
          <NextStep status={status} eventPath={eventPath} />
          {children}
        </div>
      </section>
    </PaymentPage>
  );
}

function NextStep({
  status,
  eventPath,
}: {
  readonly status: OrderStatusPresentation;
  readonly eventPath: string | null;
}) {
  const router = useRouter();
  const [checking, startCheck] = useTransition();
  const [asked, setAsked] = useState(false);
  const centred = (words: string) => <span className={order['centred']}>{words}</span>;

  if (status.next === 'check')
    return (
      <div className={styles['steps']}>
        <button
          type="button"
          disabled={checking}
          className={order['cta']}
          onClick={() => {
            setAsked(true);
            startCheck(() => {
              router.refresh();
            });
          }}
        >
          {centred(checking ? 'Checking' : 'Check again')}
        </button>
        <Link href="/tickets" className={order['grey']}>
          Go to Tickets
        </Link>
        <p role="status" className={styles['answer']}>
          {asked && !checking ? 'No change yet. Try again in a minute.' : ''}
        </p>
      </div>
    );
  if (status.next === 'tickets')
    return (
      <div className={styles['steps']}>
        <Link href="/tickets" className={order['cta']}>
          {centred('View tickets')}
        </Link>
        <Link href="/explore" className={order['grey']}>
          Find another event
        </Link>
      </div>
    );
  return (
    <div className={styles['steps']}>
      {status.next === 'choose-again' && eventPath ? (
        <>
          <Link href={eventPath} className={order['cta']}>
            {centred('Back to the event')}
          </Link>
          <Link href="/explore" className={order['grey']}>
            Find another event
          </Link>
        </>
      ) : (
        <Link href="/explore" className={order['cta']}>
          {centred('Find another event')}
        </Link>
      )}
    </div>
  );
}
