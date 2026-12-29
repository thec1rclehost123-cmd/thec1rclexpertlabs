import ui from '@/components/ui/ui.module.css';

import explore from './Explore.module.css';
import styles from './Search.module.css';

import type { ReactNode } from 'react';

const CARDS = [1, 2, 3, 4, 5];

/** The glow and the question every state of Search starts with. */
export function SearchPageFrame({ children }: { readonly children: ReactNode }) {
  return (
    <div className={`${ui['page'] ?? ''} ${explore['page'] ?? ''}`}>
      <div aria-hidden="true" className={styles['glow']} />
      <div className={styles['wrap']}>
        <h1 className={styles['title']}>What are you in the mood for?</h1>
        {children}
      </div>
    </div>
  );
}

export function SearchCardsLoading({ label }: { readonly label: string }) {
  return (
    <>
      <p role="status" className={styles['subtitle']}>
        {label}
      </p>
      <div aria-hidden="true" className={explore['grid']}>
        {CARDS.map((card) => (
          <div key={card} className={explore['bone']} />
        ))}
      </div>
    </>
  );
}
