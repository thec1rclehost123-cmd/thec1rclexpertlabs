import styles from './slot-requests.module.css';

import type { SlotRequestStatus } from '@/data/partner-data-source';

const cards: readonly {
  readonly status: SlotRequestStatus;
  readonly label: string;
  readonly note: string;
}[] = [
  { status: 'pending', label: 'Pending', note: 'Needs your review' },
  { status: 'approved', label: 'Approved', note: 'Accepted requests' },
  { status: 'rejected', label: 'Rejected', note: 'Not accepted' },
  { status: 'cancelled', label: 'Cancelled', note: 'Withdrawn or called off' },
];

export function SlotRequestSummary({
  counts,
}: {
  readonly counts: Readonly<Record<SlotRequestStatus, number>>;
}) {
  const toneClass: Record<SlotRequestStatus, string | undefined> = {
    pending: styles['summaryPending'],
    approved: styles['summaryApproved'],
    rejected: styles['summaryRejected'],
    cancelled: styles['summaryCancelled'],
  };
  return (
    <section className={styles['summaryGrid']} aria-label="Slot request summary">
      {cards.map((card) => (
        <article
          className={[styles['summaryCard'], toneClass[card.status]].filter(Boolean).join(' ')}
          key={card.status}
        >
          <span>{card.label}</span>
          <strong>{counts[card.status]}</strong>
          <small>{card.note}</small>
        </article>
      ))}
    </section>
  );
}
