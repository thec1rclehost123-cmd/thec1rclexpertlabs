import Link from 'next/link';

import styles from './Home.module.css';

export function SectionTitle({
  id,
  start,
  accent,
  link,
}: {
  readonly id: string;
  readonly start: string;
  readonly accent: string;
  readonly link?: { readonly href: string; readonly label: string };
}) {
  return (
    <div className={styles['titleRow']}>
      <h2 id={id} className={styles['title']}>
        <span aria-hidden="true" className={styles['bar']} />
        <span>
          {start} <em>{accent}</em>
        </span>
      </h2>
      {link ? (
        <Link href={link.href} aria-label={link.label} className={styles['seeAll']}>
          See all
        </Link>
      ) : null}
    </div>
  );
}
