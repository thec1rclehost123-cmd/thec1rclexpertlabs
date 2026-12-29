'use client';

/* eslint-disable no-restricted-syntax -- the printed ticket grows with the number of lines on it */

import Link from 'next/link';
import { useState, type CSSProperties, type SyntheticEvent } from 'react';

import { EventIcon } from '@/features/event-detail/components/EventIcon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import {
  formatEventTime,
  formatMoney,
  formatShortDay,
} from '@/features/event-detail/event-detail-format';

import { BookingFeeDisclosure } from './BookingFeeDisclosure';
import styles from './OrderStep.module.css';
import { PaymentPage } from './PaymentScreens';
import { RefundPolicyDisclosure } from './RefundPolicyDisclosure';
import { TicketBars } from './TicketBars';

import type { BookingEventFixture, BookingTicketTier } from '../types/booking.types';
import type { CheckoutQuoteResponse } from '@c1rcle/contracts';

/** More lines than this and the stub just counts the tickets. */
const MOST_STUB_LINES = 3;

export interface OrderLine {
  readonly id: string;
  readonly name: string;
  readonly quantity: number;
  /** Null until the server has priced it. */
  readonly amountPaise: number | null;
  readonly note?: string | undefined;
}

function whoMayUse(ticket: BookingTicketTier): string {
  const { audienceType, minAge, maxAge } = ticket;
  const who =
    audienceType === 'COUPLE'
      ? 'one man and one woman on each ticket'
      : audienceType && audienceType !== 'GENERAL' && audienceType !== 'GROUP'
        ? `${audienceType.toLowerCase()} guests only`
        : '';
  const age =
    minAge != null && maxAge != null
      ? `ages ${String(minAge)} to ${String(maxAge)}`
      : minAge != null
        ? `${String(minAge)} and over`
        : maxAge != null
          ? `${String(maxAge)} and under`
          : '';
  return `${ticket.name}: ${[who, age].filter(Boolean).join(', ')}`;
}

function PromoCode({
  applied,
  accepted,
  discountPaise,
  rejected,
  onApply,
}: {
  readonly applied: string | null;
  /** The code the server used in its price. */
  readonly accepted: string | null;
  readonly discountPaise: number;
  readonly rejected: boolean;
  readonly onApply: (code: string | null) => void;
}) {
  const [code, setCode] = useState('');
  const [empty, setEmpty] = useState(false);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const value = code.trim();
    setEmpty(value === '');
    if (value !== '') onApply(value);
  };
  if (accepted) {
    return (
      <div className={styles['code']}>
        <div role="status" className={styles['codeUsed']}>
          <span className={styles['tick']}>
            <EventIcon name="tick" size={18} />
          </span>
          <p>
            <span className={styles['codeName']}>{accepted}</span>
            <span className={styles['codeSays']}>
              {discountPaise > 0 ? `${formatMoney(discountPaise)} off` : 'Applied'}
            </span>
          </p>
          <button
            type="button"
            aria-label={`Remove code ${accepted}`}
            className={styles['plain']}
            onClick={() => {
              setCode('');
              onApply(null);
            }}
          >
            Remove
          </button>
        </div>
      </div>
    );
  }
  const problem = empty
    ? 'Enter a code first.'
    : rejected
      ? 'We couldn’t use that code. Check the spelling, or go on without it.'
      : '';
  return (
    <form noValidate className={styles['code']} onSubmit={submit}>
      <div className={styles['codeRow']}>
        <input
          type="text"
          aria-label="Promo code"
          placeholder="Promo code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={code}
          aria-invalid={problem !== ''}
          onChange={(event) => {
            setCode(event.target.value);
            setEmpty(false);
          }}
        />
        <button type="submit" className={styles['greySmall']}>
          Apply
        </button>
      </div>
      {problem ? (
        <div role="alert">
          <p className={styles['codeProblem']}>
            {problem}
            {rejected && applied && !empty ? (
              <button
                type="button"
                className={styles['plain']}
                onClick={() => {
                  setCode('');
                  onApply(null);
                }}
              >
                Go on without it
              </button>
            ) : null}
          </p>
        </div>
      ) : null}
    </form>
  );
}

export function OrderStep({
  event,
  standalone,
  upgrading,
  lines,
  what,
  quote,
  free,
  open,
  paying,
  confirming,
  buttonLabel,
  buttonDisabled,
  notice,
  problem,
  alreadyBooked,
  promo,
  restricted,
  attested,
  onAttest,
  onBack,
  backDisabled,
  onPay,
}: {
  readonly event: BookingEventFixture;
  readonly standalone: boolean;
  readonly upgrading: boolean;
  readonly lines: readonly OrderLine[];
  readonly what: string;
  readonly quote: CheckoutQuoteResponse | null;
  readonly free: boolean;
  /** False when this night can't be paid for online. */
  readonly open: boolean;
  readonly paying: boolean;
  /** Paid in the window, and the server is confirming it. */
  readonly confirming: boolean;
  readonly buttonLabel: string;
  readonly buttonDisabled: boolean;
  readonly notice: string | null;
  readonly problem: string | null;
  readonly alreadyBooked: boolean;
  readonly promo: {
    readonly applied: string | null;
    readonly rejected: boolean;
    readonly onApply: (code: string | null) => void;
  } | null;
  readonly restricted: readonly BookingTicketTier[];
  readonly attested: boolean;
  readonly onAttest: (yes: boolean) => void;
  readonly onBack: () => void;
  readonly backDisabled: boolean;
  readonly onPay: () => void;
}) {
  const [feesOpen, setFeesOpen] = useState(false);
  const total = quote ? formatMoney(quote.grandTotalPaise) : free ? 'Free' : null;
  const money = (paise: number | undefined) => (paise === undefined ? '—' : formatMoney(paise));
  const feesPaise = quote
    ? quote.platformFeePaise + quote.paymentFeePaise + quote.gstPaise
    : undefined;
  const stubLines =
    lines.length > MOST_STUB_LINES
      ? [what]
      : lines.map((line) => `${String(line.quantity)} ${line.name}`);

  return (
    <PaymentPage event={event} standalone={standalone}>
      <section aria-labelledby="checkout-heading" className={styles['order']}>
        <div className={styles['head']}>
          {paying ? null : (
            <button
              type="button"
              aria-label="Back to tickets"
              disabled={backDisabled}
              className={styles['round']}
              onClick={onBack}
            >
              <EventIcon name="back" />
            </button>
          )}
          <h1 id="checkout-heading" className={styles['title']}>
            Checkout
          </h1>
        </div>

        <div className={styles['printer']}>
          <div aria-hidden="true" className={styles['slot']} />
          <div className={styles['feed']} style={{ '--lines': stubLines.length } as CSSProperties}>
            <div className={styles['printed']}>
              <div className={styles['printedBody']}>
                <div aria-hidden="true" className={styles['printedArt']}>
                  <EventPosterArt subject={event} />
                </div>
                <div className={styles['printedFoot']}>
                  <div className={styles['printedText']}>
                    <p className={styles['hidden']}>{event.title}</p>
                    {stubLines.map((line, index) => (
                      <p key={index} data-long={line.length > 14} className={styles['printedName']}>
                        {line}
                      </p>
                    ))}
                    <p className={styles['printedDay']}>
                      {formatShortDay(event.startsAt)}, {formatEventTime(event.startsAt)}
                    </p>
                  </div>
                  <span className={styles['printedBars']}>
                    <TicketBars width={84} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <section aria-label="Your bill" className={styles['bill']}>
            {lines.map((line) => (
              <div key={line.id} className={styles['billRow']}>
                <span>
                  {line.quantity} {line.name}
                  {line.note ? <span className={styles['billNote']}>{line.note}</span> : null}
                </span>
                <span>
                  {free ? 'Free' : line.amountPaise === null ? '—' : formatMoney(line.amountPaise)}
                </span>
              </div>
            ))}
            {free ? null : (
              <>
                <button
                  type="button"
                  aria-expanded={feesOpen}
                  className={styles['feesButton']}
                  onClick={() => {
                    setFeesOpen(!feesOpen);
                  }}
                >
                  <span>
                    Fees and GST
                    <span data-open={feesOpen} className={styles['chevron']}>
                      <EventIcon name="down" size={16} />
                    </span>
                  </span>{' '}
                  <span>{money(feesPaise)}</span>
                </button>
                {feesOpen ? (
                  <div className={styles['fees']}>
                    <div className={styles['billRow']}>
                      <span>C1RCLE booking fee</span>
                      <span>{money(quote?.platformFeePaise)}</span>
                    </div>
                    {quote && (quote.paymentFeePaise > 0 || quote.feePolicy) ? (
                      <div className={styles['billRow']}>
                        <span>Additional C1RCLE fee</span>
                        <span>{money(quote.paymentFeePaise)}</span>
                      </div>
                    ) : null}
                    <div className={styles['billRow']}>
                      <span>GST on fees</span>
                      <span>{money(quote?.gstPaise)}</span>
                    </div>
                  </div>
                ) : null}
              </>
            )}
            {quote && quote.discountPaise > 0 ? (
              <div className={styles['cut']}>
                <span>
                  {quote.appliedPromoCode ? `Code ${quote.appliedPromoCode}` : 'Discount'}
                </span>
                <span>−{formatMoney(quote.discountPaise)}</span>
              </div>
            ) : null}
            <div className={styles['total']}>
              <span>Total</span>
              <span aria-live="polite">{total ?? '—'}</span>
            </div>
          </section>
        </div>

        {paying ? (
          <div role="status" className={styles['waiting']}>
            <h2 className={styles['waitingTitle']}>
              {confirming ? 'Confirming your payment' : `Pay ${total ?? ''} in the payment window`}
            </h2>
            <p>
              {confirming
                ? 'Keep this page open and please don’t pay again. It can take up to a minute.'
                : 'Keep this page open. Money only leaves your account when you approve it.'}
            </p>
            <p className={styles['waitingRow']}>
              <span aria-hidden="true" className={styles['spinner']} />
              {confirming ? 'Getting your ticket ready' : 'Waiting for your payment'}
            </p>
          </div>
        ) : (
          <div className={styles['details']}>
            {upgrading ? (
              <p className={styles['card']}>
                This is an upgrade. Your current ticket stays valid unless payment succeeds.
              </p>
            ) : null}
            {promo && open ? (
              <PromoCode
                applied={promo.applied}
                accepted={quote?.appliedPromoCode ?? null}
                discountPaise={quote?.discountPaise ?? 0}
                rejected={promo.rejected}
                onApply={promo.onApply}
              />
            ) : null}
            {restricted.length > 0 ? (
              <div className={styles['card']}>
                <h2 className={styles['cardTitle']}>Who these tickets are for</h2>
                <ul>
                  {restricted.map((ticket) => (
                    <li key={ticket.id}>{whoMayUse(ticket)}</li>
                  ))}
                </ul>
                <label className={styles['attest']}>
                  <input
                    type="checkbox"
                    checked={attested}
                    onChange={(change) => {
                      onAttest(change.currentTarget.checked);
                    }}
                  />
                  <span aria-hidden="true" className={styles['box']}>
                    <EventIcon name="tick" size={18} />
                  </span>
                  <span>I confirm everyone coming fits this</span>
                </label>
              </div>
            ) : null}
            {free ? (
              <div className={styles['card']}>
                <h2 className={styles['cardTitle']}>Nothing to pay</h2>
                <p>We’ll keep one spot for you, and your ticket will be in Tickets.</p>
              </div>
            ) : open ? (
              <div className={styles['card']}>
                <h2 className={styles['cardTitle']}>Pay with</h2>
                <p>
                  You choose how to pay in the next window. It’s run by Razorpay, so we never see
                  your card or bank details.
                </p>
              </div>
            ) : (
              <div role="status" className={styles['card']}>
                <h2 className={styles['cardTitle']}>Tickets unavailable</h2>
                <p>You can’t buy tickets for this night online right now.</p>
              </div>
            )}
            {quote ? <BookingFeeDisclosure policy={quote.feePolicy} /> : null}
            {free ? null : <RefundPolicyDisclosure policy={event.refundPolicy} />}
          </div>
        )}

        {paying || !(free || open || problem || notice) ? null : (
          <div className={styles['payBar']}>
            {problem ? (
              <p role="alert" className={styles['problem']}>
                {problem}
              </p>
            ) : null}
            {notice ? (
              <p role="status" className={styles['notice']}>
                {notice}
              </p>
            ) : null}
            {alreadyBooked ? (
              <p role="status" className={styles['notice']}>
                You’re already on the list. <Link href="/tickets">See your ticket</Link>
              </p>
            ) : null}
            {free || open ? (
              <button
                type="button"
                disabled={buttonDisabled}
                className={styles['cta']}
                onClick={onPay}
              >
                <span>{buttonLabel}</span> {total ? <span>{total}</span> : null}
              </button>
            ) : null}
          </div>
        )}
      </section>
    </PaymentPage>
  );
}
