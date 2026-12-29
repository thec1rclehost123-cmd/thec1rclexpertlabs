import styles from '@/features/booking/components/Confirmation.module.css';

export default function ConfirmationLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading your booking"
      className={`${styles['going'] ?? ''} ${styles['loading'] ?? ''}`}
    >
      <div className={styles['band']}>&nbsp;</div>
      <div aria-hidden="true" className={styles['main']}>
        <div className={styles['record']}>
          <div className={styles['disc']}>
            <div />
          </div>
          <div className={styles['sleeve']} />
        </div>
        <div className={styles['words']}>
          <span className={styles['line']} />
          <span className={styles['line']} />
          <span className={styles['line']} />
          <span className={styles['line']} />
        </div>
      </div>
    </div>
  );
}
