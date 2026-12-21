'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { WarningIcon } from '@c1rcle/icons';
import { Button, TextField } from '@c1rcle/ui';

import { Modal } from '@/components/admin/modal';

import type { ReactNode } from 'react';

/**
 * The console's one "Are you sure?" step for important actions. Every
 * record-changing click (approve, reject, cancel, pause, reinstate, run…)
 * goes through this instead of firing straight away.
 *
 *   const { confirm, dialog } = useConfirm();
 *   …
 *   onClick={() => void confirm({ title: 'Pause sales?', … }).then((result) => {
 *     if (result !== null) pauseMutation.mutate(event.id);
 *   })}
 *   …
 *   {dialog}
 */
export interface ConfirmOptions {
  /** A question: "Approve this proposal?" */
  readonly title: string;
  /** What will happen, in plain words. */
  readonly consequence: ReactNode;
  /** Optional facts about the record being changed (name, amount, ID…). */
  readonly details?: ReactNode;
  /** Names the action: "Yes, approve". */
  readonly confirmLabel: string;
  /** Label for backing out. Defaults to "Go back". */
  readonly cancelLabel?: string;
  readonly tone?: 'primary' | 'destructive';
  /** Only for actions the gateway records a reason for. */
  readonly reason?: {
    readonly required: boolean;
    readonly label: string;
    readonly placeholder?: string;
    /** Minimum trimmed length the gateway accepts (e.g. 3). */
    readonly minLength?: number;
  };
}

export interface ConfirmResult {
  /** Trimmed reason text; '' when no reason was asked or given. */
  readonly reason: string;
}

interface Pending {
  readonly options: ConfirmOptions;
  readonly resolve: (result: ConfirmResult | null) => void;
}

export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<ConfirmResult | null>((resolve) => {
        setPending({ options, resolve });
      }),
    [],
  );

  const settle = useCallback(
    (result: ConfirmResult | null) => {
      pending?.resolve(result);
      setPending(null);
    },
    [pending],
  );

  const dialog =
    pending === null ? null : (
      <ConfirmDialog
        // Remount per request so the reason box always starts empty.
        key={pending.options.title + pending.options.confirmLabel}
        options={pending.options}
        onCancel={() => {
          settle(null);
        }}
        onConfirm={(result) => {
          settle(result);
        }}
      />
    );

  return { confirm, dialog };
}

function ConfirmDialog({
  options,
  onCancel,
  onConfirm,
}: {
  readonly options: ConfirmOptions;
  readonly onCancel: () => void;
  readonly onConfirm: (result: ConfirmResult) => void;
}) {
  const [reason, setReason] = useState('');
  const backRef = useRef<HTMLButtonElement>(null);
  const minLength = options.reason?.minLength ?? 1;
  const reasonMissing = options.reason?.required === true && reason.trim().length < minLength;

  // Safe default: focus "Go back", so a stray Enter never confirms. When a
  // reason is required the admin has to type anyway, so focus the box.
  useEffect(() => {
    if (options.reason === undefined) {
      backRef.current?.focus();
    }
  }, [options.reason]);

  return (
    <Modal open onClose={onCancel} title={options.title} className="max-w-md">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reasonMissing) {
            onConfirm({ reason: reason.trim() });
          }
        }}
      >
        {options.details === undefined ? null : (
          <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
            {options.details}
          </div>
        )}

        <p
          className={
            options.tone === 'destructive'
              ? 'flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-foreground'
              : 'flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground'
          }
        >
          <WarningIcon
            className={
              options.tone === 'destructive'
                ? 'mt-0.5 size-4 shrink-0 text-destructive'
                : 'mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400'
            }
            aria-hidden="true"
          />
          <span>{options.consequence}</span>
        </p>

        {options.reason === undefined ? null : (
          <TextField
            label={
              options.reason.required ? options.reason.label : `${options.reason.label} (optional)`
            }
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
            placeholder={options.reason.placeholder}
            autoComplete="off"
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the admin must type here next
            autoFocus
            {...(reasonMissing && reason !== ''
              ? {
                  error:
                    minLength > 1
                      ? `Please enter at least ${String(minLength)} characters.`
                      : 'Please enter a reason.',
                }
              : {})}
          />
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button ref={backRef} type="button" variant="outline" onClick={onCancel}>
            {options.cancelLabel ?? 'Go back'}
          </Button>
          <Button
            type="submit"
            variant={options.tone === 'destructive' ? 'destructive' : 'primary'}
            disabled={reasonMissing}
          >
            {options.confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
