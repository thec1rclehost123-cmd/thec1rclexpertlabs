import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EventDateTimeSection } from './EventEditorParts';

import type { CalendarMonth } from '@/data/partner-data-source';

const december: CalendarMonth = {
  key: '2026-12',
  label: 'December 2026',
  firstDayOffset: 2,
  daysInMonth: 31,
  days: Array.from({ length: 31 }, (_, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, '0')}`,
    day: index + 1,
    state: 'unavailable' as const,
    events: [],
    slots: [],
  })),
};

describe('EventDateTimeSection past dates', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-22T10:00:00+05:30'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('disables dates before today in IST and keeps today and later open', () => {
    render(
      <EventDateTimeSection
        months={[december]}
        selectedDate=""
        editorRole="venue"
        onDate={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '21' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '22' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '30' })).toBeEnabled();
  });
});
