import Link from 'next/link';

import ui from '@/components/ui/ui.module.css';

import { LEGAL, type LegalKey } from './legal-text';
import styles from './LegalView.module.css';

const keys: readonly LegalKey[] = ['privacy', 'terms', 'refunds'];

const shortVersion = [
  {
    title: 'You ask in time and we approve it',
    text: 'You get the ticket price back. The booking fee is kept.',
  },
  { title: 'The host cancels', text: 'You get everything back, booking fee included.' },
  { title: 'Where it goes', text: 'Back to the way you paid.' },
];

/** Privacy, terms and refunds share one page. */
export function LegalView({ document }: { readonly document: LegalKey }) {
  const { title, updated, sections } = LEGAL[document];
  const ready = sections.every((section) => section.text.length > 0);
  const anchor = (index: number) => `${document}-${String(index + 1)}`;
  return (
    <div className={ui['page']}>
      <div className={styles['wrap']}>
        <h1 className={styles['heading']}>{title}</h1>
        {updated ? <p className={styles['updated']}>Last updated {updated}</p> : null}
        <nav aria-label="Policies" className={styles['switch']}>
          {keys.map((key) => (
            <Link key={key} href={`/${key}`} aria-current={key === document ? 'page' : undefined}>
              {LEGAL[key].title}
            </Link>
          ))}
        </nav>
        <div className={styles['columns']}>
          {ready ? (
            <nav aria-label="On this page" className={styles['contents']}>
              {sections.map((section, index) => (
                <a key={section.title} href={`#${anchor(index)}`}>
                  {section.title}
                </a>
              ))}
            </nav>
          ) : null}
          <div className={styles['body']}>
            {document === 'refunds' ? (
              <section className={styles['short']}>
                <h2>The short version</h2>
                {shortVersion.map((item) => (
                  <div key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                ))}
              </section>
            ) : null}
            {ready ? (
              sections.map((section, index) => (
                <section key={section.title} id={anchor(index)} className={styles['part']}>
                  <h2>{section.title}</h2>
                  {section.text.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </section>
              ))
            ) : (
              <>
                <section className={styles['pending']}>
                  <h2>We’re still writing this page</h2>
                  <p>Need to know something now? Ask us and a person will answer.</p>
                  <Link href="/help?topic=other" className={ui['pill']}>
                    Ask us
                  </Link>
                </section>
                <section className={styles['part']}>
                  <h2>What it will cover</h2>
                  <ul className={styles['cover']}>
                    {sections.map((section) => (
                      <li key={section.title}>{section.title}</li>
                    ))}
                  </ul>
                </section>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
