'use client';

import { useState } from 'react';

import { Icon } from '@/components/ui/Icon';

import styles from './Account.module.css';
import { ProfileEventCard } from './ProfileEventCard';

import type { ProfileEventSummary } from '../types/profile.types';

const PAGE_SIZE = 12;

export function ProfileEventCollection({
  events,
  label,
}: {
  events: readonly ProfileEventSummary[];
  label: string;
}) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(events.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const visibleEvents = events.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  if (events.length === 0) return null;

  return (
    <>
      <div className={styles['grid']}>
        {visibleEvents.map((event) => (
          <ProfileEventCard key={event.id} event={event} />
        ))}
      </div>
      {pageCount > 1 ? (
        <nav aria-label={`${label} pages`} className={styles['pager']}>
          <button
            type="button"
            onClick={() => {
              setPage(currentPage - 1);
            }}
            disabled={currentPage === 0}
            aria-label={`Previous ${label.toLowerCase()} page`}
          >
            <Icon name="next" />
          </button>
          <span aria-live="polite">
            {currentPage + 1} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => {
              setPage(currentPage + 1);
            }}
            disabled={currentPage + 1 >= pageCount}
            aria-label={`Next ${label.toLowerCase()} page`}
          >
            <Icon name="next" />
          </button>
        </nav>
      ) : null}
    </>
  );
}
