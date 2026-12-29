import type { UserTicketItem } from './types/tickets.types';

/** Saves the night as a calendar file, which every phone and computer can open. */
export function downloadCalendarEvent(ticket: UserTicketItem) {
  if (!ticket.startsAt) return;
  const startsAt = new Date(ticket.startsAt);
  if (Number.isNaN(startsAt.getTime())) return;

  const endsAt = ticket.endsAt ? new Date(ticket.endsAt) : null;
  const validEnd = endsAt && !Number.isNaN(endsAt.getTime()) && endsAt > startsAt ? endsAt : null;
  const calendarDate = (date: Date) =>
    date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '');
  const escapeText = (value: string) =>
    value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const location = [ticket.venueName, ticket.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
  const eventTitle = ticket.eventTitle.trim();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//THE C1RCLE//Guest Portal//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${escapeText(ticket.id)}@thec1rcle`,
    `DTSTAMP:${calendarDate(new Date())}`,
    `DTSTART:${calendarDate(startsAt)}`,
    ...(validEnd ? [`DTEND:${calendarDate(validEnd)}`] : []),
    `SUMMARY:${escapeText(eventTitle)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${eventTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'c1rcle-event'}.ics`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
