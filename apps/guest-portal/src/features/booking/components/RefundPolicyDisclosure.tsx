import { refundRule } from '@/features/event-detail/event-detail-format';

import styles from './OrderStep.module.css';

import type { BookingEventFixture } from '../types/booking.types';

export function RefundPolicyDisclosure({
  policy,
}: {
  readonly policy: BookingEventFixture['refundPolicy'];
}) {
  return (
    <section aria-label="Refunds" className={styles['small']}>
      <h2 className={styles['smallTitle']}>Refunds</h2>
      <p>
        {policy
          ? refundRule(policy)
          : 'The host hasn’t shared a refund policy. Please ask them before you pay.'}
      </p>
    </section>
  );
}
