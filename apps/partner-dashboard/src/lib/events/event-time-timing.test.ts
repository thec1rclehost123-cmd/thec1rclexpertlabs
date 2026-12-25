import { describe, expect, it } from 'vitest';

import { eventTimingHint, eventTimingIssue, eventTimingSummary } from './event-time';

const at = (time: string, endTime: string) => ({ date: '2026-12-23', time, endTime });

describe('event start/end timing', () => {
  it('treats 9 PM → 1 AM as an overnight 4-hour event ending the next day', () => {
    const summary = eventTimingSummary(at('21:00', '01:00'));
    expect(summary).toEqual({
      kind: 'ok',
      durationMinutes: 240,
      endsNextDay: true,
      endDate: '2026-12-24',
    });
    expect(eventTimingIssue(at('21:00', '01:00'))).toBeNull();
    expect(eventTimingHint(summary)).toBe('Ends next day · Thu, 24 Dec · 4 hr event');
  });

  it('accepts a same-day range', () => {
    expect(eventTimingHint(eventTimingSummary(at('18:00', '22:30')))).toBe(
      'Same day · 4 hr 30 min event',
    );
  });

  it('allows long overnight events with no maximum length (8 PM → 4 PM is 20 hr)', () => {
    const summary = eventTimingSummary(at('20:00', '16:00'));
    expect(summary).toEqual({
      kind: 'ok',
      durationMinutes: 1200,
      endsNextDay: true,
      endDate: '2026-12-24',
    });
    expect(eventTimingIssue(at('20:00', '16:00'))).toBeNull();
    expect(eventTimingHint(summary)).toBe('Ends next day · Thu, 24 Dec · 20 hr event');
  });

  it('rejects an end equal to the start', () => {
    expect(eventTimingIssue(at('9:00 PM', '21:00'))).toMatch(/different from the start/);
  });

  it('allows any overnight length up to just under 24 hours', () => {
    expect(eventTimingIssue(at('20:00', '08:15'))).toBeNull();
    expect(eventTimingSummary(at('20:00', '19:45'))).toMatchObject({ durationMinutes: 1425 });
  });

  it('says nothing until both times are set', () => {
    expect(eventTimingSummary({ date: '2026-12-23', time: '21:00' })).toBeNull();
    expect(eventTimingIssue({ date: '2026-12-23', time: '21:00', endTime: '' })).toBeNull();
  });
});
