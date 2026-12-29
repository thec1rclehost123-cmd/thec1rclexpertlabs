'use client';

import { useEffect, useState } from 'react';

import { Icon } from '@/components/ui/Icon';

import styles from './Place.module.css';

/** `path` is the page's own address, so anything extra in the address bar is never shared. */
export function CopyLinkButton({
  path,
  wide = false,
}: {
  readonly path: string;
  readonly wide?: boolean;
}) {
  const [result, setResult] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => {
      setResult(null);
    }, 2_600);
    return () => {
      window.clearTimeout(timer);
    };
  }, [result]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setResult({ text: 'Link copied' });
    } catch {
      setResult({ text: 'The link didn’t copy. Try again.' });
    }
  };
  return (
    <>
      <button
        type="button"
        aria-label={wide ? undefined : 'Copy link'}
        className={wide ? styles['wideButton'] : styles['roundButton']}
        onClick={() => void copy()}
      >
        <Icon name="share" />
        {wide ? 'Copy link' : null}
      </button>
      <span role="status" className={styles['toastHolder']}>
        {result ? <span className={styles['toast']}>{result.text}</span> : null}
      </span>
    </>
  );
}
