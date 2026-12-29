import styles from './OrderStep.module.css';

import type { CheckoutQuoteResponse } from '@c1rcle/contracts';

/** Describes the exact server policy accompanying the quoted amounts; never prices on the client. */
export function BookingFeeDisclosure({
  policy,
}: {
  readonly policy: CheckoutQuoteResponse['feePolicy'];
}) {
  if (!policy) return null;
  return (
    <section aria-label="Test fee policy" className={styles['small']}>
      <h2 className={styles['smallTitle']}>Test pricing policy: {policy.label}</h2>
      <p>
        You pay the C1RCLE booking fee and additional C1RCLE fee shown above. These rates are for
        non-production testing; production rates are not approved.
      </p>
      <p>
        Eligible guest-requested refunds cover the selected tickets’ admission value. C1RCLE fees
        and taxes are excluded under this test policy.
      </p>
      <p>
        Organizer or C1RCLE cancellation, or a qualifying material change: refunds include the full
        affected amount originally paid, including applicable fees and taxes.
      </p>
      <p>Policy version: {policy.version}</p>
    </section>
  );
}
