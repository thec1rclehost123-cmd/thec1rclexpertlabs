import Link from 'next/link';

import { formatMoney } from '@/features/event-detail/event-detail-format';

import styles from './Confirmation.module.css';

import type { OrderStatusPresentation } from '../status-presentation';
import type { BookingConfirmationFixture, BookingEventFixture } from '../types/booking.types';

const money = (paise: number) => (paise === 0 ? 'Free' : formatMoney(paise));

/** The facts of the booking, and the receipt exactly as the server recorded it. */
export function BookingDetails({
  confirmation,
  event,
  status,
  addressPrivate,
}: {
  readonly confirmation: BookingConfirmationFixture;
  readonly event: BookingEventFixture;
  readonly status: OrderStatusPresentation;
  readonly addressPrivate: boolean;
}) {
  const known = event.detailsAvailable !== false;
  const receipt = confirmation.receiptFacts;
  const refunded = confirmation.refundedPaise ?? 0;
  const lines: readonly (readonly [string, number])[] = receipt
    ? [
        ['Tickets, after any discount', receipt.admissionPaise],
        ['Cover', receipt.coverPaise],
        ['Extras', receipt.addOnPaise],
        ['Discount, already taken off', receipt.discountPaise],
        ['Platform fee', receipt.platformFeePaise],
        ['Payment fee', receipt.paymentFeePaise],
        ['Tax on fees', receipt.feeTaxPaise],
      ]
    : [];
  return (
    <div className={styles['cards']}>
      <section aria-labelledby="booking-heading" className={styles['card']}>
        <h2 id="booking-heading" className={styles['cardTitle']}>
          Your booking
        </h2>
        <dl className={styles['rows']}>
          <div>
            <dt>Status</dt>
            <dd>{status.label}</dd>
          </div>
          <div>
            <dt>Tickets</dt>
            <dd>
              {confirmation.quantity} × {confirmation.tierName}
            </dd>
          </div>
          {known && addressPrivate ? (
            <div>
              <dt>Address</dt>
              <dd>Kept private by the host</dd>
            </div>
          ) : known && event.address && event.address !== event.city ? (
            <div>
              <dt>Address</dt>
              <dd>{event.address}</dd>
            </div>
          ) : null}
          <div>
            <dt>Booking number</dt>
            <dd>{confirmation.bookingReference}</dd>
          </div>
          <div className={styles['total']}>
            <dt>{status.amountLabel}</dt>
            <dd>{money(confirmation.total.amountPaise)}</dd>
          </div>
        </dl>
        {refunded > 0 ? (
          <dl aria-label="Refund totals" className={styles['rows']}>
            <div>
              <dt>Refunded so far</dt>
              <dd>{formatMoney(refunded)}</dd>
            </div>
            <div>
              <dt>Not refunded</dt>
              <dd>{formatMoney(confirmation.total.amountPaise - refunded)}</dd>
            </div>
          </dl>
        ) : null}
        <Link
          href={`/help?booking=${encodeURIComponent(confirmation.bookingReference)}`}
          className={styles['textLink']}
        >
          Need help with this booking?
        </Link>
      </section>
      {receipt ? (
        <section aria-label="Payment receipt" className={styles['card']}>
          <h2 className={styles['cardTitle']}>Receipt</h2>
          <dl className={styles['rows']}>
            {lines.map(([label, amount], index) =>
              index === 0 || amount > 0 ? (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{formatMoney(amount)}</dd>
                </div>
              ) : null,
            )}
            <div className={styles['total']}>
              <dt>Total paid</dt>
              <dd>{formatMoney(receipt.grandTotalPaise)}</dd>
            </div>
          </dl>
          {receipt.providerPaymentId ? (
            <p className={styles['small']}>Payment number: {receipt.providerPaymentId}</p>
          ) : null}
          {receipt.bookingFeePolicyVersion ? (
            <p className={styles['small']}>Fee rules used: {receipt.bookingFeePolicyVersion}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
