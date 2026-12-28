'use client';

import { useEffect, useState } from 'react';

import { CheckIcon, CopyIcon } from '@c1rcle/icons';

/** A full ID with a copy button, for use inside a line of text. */
export function CopyableId({
  value,
  label = 'ID',
}: {
  readonly value: string;
  /** Names the copy button when several IDs sit close together. */
  readonly label?: string;
}) {
  return (
    <span className="inline-flex items-start gap-1">
      <span className="break-all font-mono text-foreground/80">{value}</span>
      <CopyButton label={label} value={value} />
    </span>
  );
}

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
  return (
    <p className="flex items-start gap-1 text-xs text-muted-foreground">
      <span className="shrink-0">{label}:</span>
      <span className="break-all font-mono text-foreground/80">{value}</span>
      {copyable ? <CopyButton label={label} value={value} /> : null}
    </p>
  );
}

function CopyButton({ label, value }: { readonly label: string; readonly value: string }) {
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
  );
}
