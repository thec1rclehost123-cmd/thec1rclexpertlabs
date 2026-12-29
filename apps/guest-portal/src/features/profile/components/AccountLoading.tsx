import { GuestSkeleton } from '@/components/loading/GuestSkeleton';

import account from './Account.module.css';
import styles from './AccountLoading.module.css';
import { AccountPage } from './AccountPage';

const wait = account['wait'] ?? '';

/** Waiting shapes for a page with a big title, over a grid of posters or a list of rows. */
export function AccountLoading({
  label,
  shape,
}: {
  readonly label: string;
  readonly shape: 'profile' | 'posters' | 'rows';
}) {
  return (
    <AccountPage>
      <GuestSkeleton label={label}>
        <div aria-hidden="true">
          {shape === 'profile' ? (
            <div className={styles['split']}>
              <div className={styles['you']}>
                <div className={`${wait} ${styles['circle'] ?? ''}`} />
                <div className={`${wait} ${styles['name'] ?? ''}`} />
                <div className={`${wait} ${styles['pill'] ?? ''}`} />
              </div>
              <div>
                <div className={`${wait} ${styles['line'] ?? ''}`} />
                <div className={`${wait} ${styles['wide'] ?? ''}`} />
                <Posters />
              </div>
            </div>
          ) : (
            <>
              <div className={`${wait} ${styles['title'] ?? ''}`} />
              {shape === 'posters' ? (
                <Posters />
              ) : (
                Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className={`${wait} ${styles['row'] ?? ''}`} />
                ))
              )}
            </>
          )}
        </div>
      </GuestSkeleton>
    </AccountPage>
  );
}

function Posters() {
  return (
    <div className={account['grid']}>
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className={`${wait} ${styles['poster'] ?? ''}`} />
      ))}
    </div>
  );
}
