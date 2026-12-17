'use client';

import { useEffect, useState } from 'react';

import { CheckIcon, CopyIcon } from '@c1rcle/icons';

/**
 * A secondary line under a record's name that says what the value is
 * ("Host ID: …") and shows it in full — never cut with "…" — so admins can
 * read it, select it, or copy it into Lookup / support tickets.
 */
export function LabeledId({
  label,
  value,
  copyable = true,
}: {
  readonly label: string;
  readonly value: string;
  readonly copyable?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => {
      setCopied(false);
    }, 1500);
    return () => {
      clearTimeout(timer);
    };
  }, [copied]);

  return (
    <p className="flex items-start gap-1 text-xs text-muted-foreground">
      <span className="shrink-0">{label}:</span>
      <span className="break-all font-mono text-foreground/80">{value}</span>
      {copyable ? (
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
            });
          }}
          aria-label={copied ? `${label} copied` : `Copy ${label}`}
          title={copied ? 'Copied' : `Copy ${label}`}
          className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          {copied ? (
            <CheckIcon className="size-3" aria-hidden="true" />
          ) : (
            <CopyIcon className="size-3" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </p>
  );
}
