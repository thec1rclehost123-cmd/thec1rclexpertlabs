'use client';

import { toTimeInputValue } from '@/lib/events/event-time';

import { ThemedSelect } from '../ThemedSelect';

import styles from './event-editor.module.css';

import type { ThemedSelectOption } from '../ThemedSelect';

type Meridiem = 'AM' | 'PM';

const NO_TIME = 'none';
const MINUTE_STEP = 5;

const HOUR_OPTIONS: readonly ThemedSelectOption[] = Array.from({ length: 12 }, (_, index) => {
  const hour = String(index + 1);
  return { value: hour, label: hour };
});

function minuteOptions(current: number | null): ThemedSelectOption[] {
  const minutes = Array.from({ length: 60 / MINUTE_STEP }, (_, index) => index * MINUTE_STEP);
  if (current !== null && !minutes.includes(current)) {
    minutes.push(current);
    minutes.sort((a, b) => a - b);
  }
  return minutes.map((minute) => {
    const label = String(minute).padStart(2, '0');
    return { value: label, label };
  });
}

function toClock(hour12: number, minutes: number, meridiem: Meridiem): string {
  const hours = (hour12 % 12) + (meridiem === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export interface ClockTimeFieldProps {
  /** Put on the hour control, so a `<label htmlFor>` names the field. */
  readonly id?: string | undefined;
  /** Field name used in the controls' accessible names, e.g. "Start time". */
  readonly label: string;
  /** A stored clock value: "21:00" or "9:00 PM". Empty means no time. */
  readonly value: string | undefined;
  /** Called with `HH:MM` (24 hour), or '' when an optional time is cleared. */
  readonly onChange: (value: string) => void;
  /** Lets the user clear the time with a "None" hour option. */
  readonly optional?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** AM or PM picked when the user first sets an empty time. */
  readonly defaultMeridiem?: Meridiem | undefined;
  readonly 'aria-invalid'?: boolean | undefined;
  readonly 'aria-describedby'?: string | undefined;
}

/**
 * A 12 hour clock picker (hour, minute, AM/PM). The browser's time input follows
 * the device locale and often shows 24 hour time, which made "09:00" look like
 * 9 PM when it is 9 AM. This field always says AM or PM.
 */
export function ClockTimeField({
  id,
  label,
  value,
  onChange,
  optional = false,
  disabled = false,
  defaultMeridiem = 'PM',
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: ClockTimeFieldProps) {
  const normalized = toTimeInputValue(value);
  const [hoursText, minutesText] = normalized ? normalized.split(':') : [];
  const hours = hoursText === undefined ? null : Number(hoursText);
  const minutes = minutesText === undefined ? null : Number(minutesText);
  const empty = hours === null || minutes === null;
  const hour12 = empty ? null : hours % 12 || 12;
  const meridiem: Meridiem | null = empty ? null : hours < 12 ? 'AM' : 'PM';

  const hourOptions = optional
    ? [{ value: NO_TIME, label: 'None' }, ...HOUR_OPTIONS]
    : HOUR_OPTIONS;

  const set = (next: { hour?: number; minute?: number; meridiem?: Meridiem }) => {
    const nextHour = next.hour ?? hour12;
    if (nextHour === null) return;
    onChange(
      toClock(nextHour, next.minute ?? minutes ?? 0, next.meridiem ?? meridiem ?? defaultMeridiem),
    );
  };

  return (
    <div className={styles['clockTime']} data-value={normalized}>
      <ThemedSelect
        id={id}
        aria-label={`${label} hour`}
        options={hourOptions}
        value={hour12 === null ? (optional ? NO_TIME : undefined) : String(hour12)}
        placeholder="--"
        disabled={disabled}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        wrapperClassName={styles['clockTimeHour']}
        onChange={(next) => {
          if (next === NO_TIME) onChange('');
          else set({ hour: Number(next) });
        }}
      />
      <ThemedSelect
        aria-label={`${label} minute`}
        options={minuteOptions(minutes)}
        value={minutes === null ? undefined : String(minutes).padStart(2, '0')}
        placeholder="--"
        disabled={disabled || empty}
        aria-invalid={ariaInvalid}
        wrapperClassName={styles['clockTimeMinute']}
        onChange={(next) => {
          set({ minute: Number(next) });
        }}
      />
      <div className={styles['meridiemToggle']} role="group" aria-label={`${label} AM or PM`}>
        {(['AM', 'PM'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={meridiem === option}
            disabled={disabled || empty}
            onClick={() => {
              set({ meridiem: option });
            }}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
