import { formatEventTitle } from './ticket-presentation';

import type { UserTicketItem } from './types/tickets.types';

const PRINT_STYLES = `
  body { color: #000; font-family: Arial, sans-serif; margin: 24px; }
  section { border: 1px solid #999; border-radius: 12px; break-inside: avoid; margin-bottom: 20px; padding: 20px; }
  h1 { font-size: 22px; margin: 0 0 14px; }
  dl { display: grid; gap: 8px 20px; grid-template-columns: max-content 1fr; margin: 0; }
  dt { color: #555; }
  dd { margin: 0; overflow-wrap: anywhere; }
  p { color: #555; font-size: 12px; margin: 16px 0 0; }
`;

/** Fills a blank document with one printable section per ticket. Text only, never HTML. */
export function renderPrintableTickets(target: Document, tickets: readonly UserTicketItem[]) {
  target.title = 'C1RCLE ticket';
  const style = target.createElement('style');
  style.textContent = PRINT_STYLES;
  target.head.append(style);

  for (const ticket of tickets) {
    const section = target.createElement('section');
    const heading = target.createElement('h1');
    heading.textContent = formatEventTitle(ticket.eventTitle);
    const list = target.createElement('dl');
    const rows: [string, string][] = [
      ['Date', [ticket.date, ticket.time].filter(Boolean).join(' · ')],
      ['Venue', [ticket.venueName, ticket.city].filter(Boolean).join(', ')],
      ['Ticket', ticket.tierName],
      ['Holder', ticket.custody === 'unassigned' ? 'Unassigned' : ticket.holderName],
      ['Status', ticket.status.replace('_', ' ')],
      ['Booking reference', ticket.bookingReference ?? ''],
      ['Ticket ID', ticket.id],
    ];
    for (const [label, value] of rows) {
      if (!value) continue;
      const term = target.createElement('dt');
      term.textContent = label;
      const detail = target.createElement('dd');
      detail.textContent = value;
      list.append(term, detail);
    }
    // Entry codes rotate, so a printed one would be rejected at the door.
    const note = target.createElement('p');
    note.textContent = 'For entry, show the live QR code from My Orders on THE C1RCLE.';
    section.append(heading, list, note);
    target.body.append(section);
  }
}

/** Opens the browser print dialog, which also offers "Save as PDF". */
export function printTickets(tickets: readonly UserTicketItem[]) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
  document.body.append(frame);
  const view = frame.contentWindow;
  if (!view) {
    frame.remove();
    return;
  }
  renderPrintableTickets(view.document, tickets);
  view.addEventListener('afterprint', () => {
    window.setTimeout(() => {
      frame.remove();
    }, 0);
  });
  view.focus();
  view.print();
}
