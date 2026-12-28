'use client';

import { useState } from 'react';

import { LabeledId } from '@/components/admin/labeled-id';
import { Modal } from '@/components/admin/modal';
import { fieldLabel, formatFieldValue, isIdField } from '@/lib/admin/record-fields';

import type { KeyboardEvent, MouseEvent } from 'react';

const CONTROLS = 'button, a, input, select, textarea, label';

/** Props that make a table row open something on click or Enter. */
export function clickableRow(open: () => void) {
  return {
    tabIndex: 0,
    title: 'Open details',
    className:
      'cursor-pointer hover:bg-muted/30 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    onClick: (event: MouseEvent<HTMLTableRowElement>) => {
      const target = event.target as HTMLElement;
      // Buttons and links in the row keep their own job, a cell holding an
      // open form is left alone, and selecting text to copy is not a click.
      if (
        target.closest(CONTROLS) !== null ||
        target.closest('td')?.querySelector('input, select, textarea') ||
        window.getSelection()?.toString()
      ) {
        return;
      }
      open();
    },
    onKeyDown: (event: KeyboardEvent<HTMLTableRowElement>) => {
      if (event.key === 'Enter' && event.target === event.currentTarget) {
        open();
      }
    },
  };
}

interface Selected {
  readonly title: string;
  readonly record: object;
}

/** Click a row to see every field the list holds for it, with full IDs. */
export function useRecordDetails() {
  const [selected, setSelected] = useState<Selected | null>(null);

  const rowProps = (title: string, record: object) =>
    clickableRow(() => {
      setSelected({ title, record });
    });

  const detailsDialog =
    selected === null ? null : (
      <Modal
        open
        title={selected.title}
        onClose={() => {
          setSelected(null);
        }}
      >
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {Object.entries(selected.record).map(([key, value]: [string, unknown]) =>
            isIdField(key) && typeof value === 'string' && value !== '' ? (
              <div key={key} className="sm:col-span-2">
                <dt className="sr-only">{fieldLabel(key)}</dt>
                <dd>
                  <LabeledId label={fieldLabel(key)} value={value} />
                </dd>
              </div>
            ) : (
              <div key={key}>
                <dt className="text-xs text-muted-foreground">{fieldLabel(key)}</dt>
                <dd className="break-words">{formatFieldValue(key, value)}</dd>
              </div>
            ),
          )}
        </dl>
      </Modal>
    );

  return { rowProps, detailsDialog };
}
