import styles from '@/features/booking/components/CheckoutLoading.module.css';

export default function CheckoutLoading() {
  const block = styles['block'] ?? '';
  return (
    <div role="status" aria-busy="true" aria-label="Loading tickets" className={styles['page']}>
      <div aria-hidden="true" className={styles['body']}>
        <span className={`${block} ${styles['head'] ?? ''}`} />
        <div className={styles['fan']}>
          <span className={block} />
          <span className={block} />
          <span className={block} />
        </div>
        <span className={`${block} ${styles['row'] ?? ''}`} />
        <span className={`${block} ${styles['row'] ?? ''}`} />
        <span className={`${block} ${styles['row'] ?? ''}`} />
      </div>
    </div>
  );
}
