'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import { searchHelp } from './help-articles';
import styles from './help.module.css';

import type { ReactNode } from 'react';

/** Search, then the questions. `children` is the contact column beside them. */
export function HelpArticles({ children }: { readonly children: ReactNode }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>('qr');
  const groups = searchHelp(query);

  return (
    <>
      <div className={styles['search']}>
        <Icon name="search" />
        <label htmlFor="help-search" className={ui['hidden']}>
          Search help
        </label>
        <input
          id="help-search"
          type="text"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Refund, QR code, ID…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            className={ui['round']}
            onClick={() => {
              setQuery('');
            }}
          >
            <Icon name="close" />
          </button>
        ) : null}
      </div>
      <div className={styles['columns']}>
        <div>
          {groups.map((group) => (
            <section key={group.title} className={styles['group']}>
              <h2>{group.title}</h2>
              {group.articles.map((article) => {
                const isOpen = article.id === open;
                return (
                  <div key={article.id} className={styles['article']}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? `help-${article.id}` : undefined}
                        onClick={() => {
                          setOpen(isOpen ? null : article.id);
                        }}
                      >
                        <span>{article.title}</span>
                        <Icon name="down" />
                      </button>
                    </h3>
                    {isOpen ? (
                      <div id={`help-${article.id}`} className={styles['answer']}>
                        <ol>
                          {article.steps.map((step) => (
                            <li key={step}>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                        {article.link ? (
                          <Link href={article.link.href}>{article.link.label}</Link>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ))}
          {groups.length === 0 ? (
            <div role="status" className={styles['nothing']}>
              <p>Nothing on “{query.trim()}”</p>
              <p>Try another word, or write to us and a person will answer.</p>
            </div>
          ) : null}
        </div>
        {children}
      </div>
    </>
  );
}
