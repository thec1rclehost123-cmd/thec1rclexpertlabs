import { expect, it } from 'vitest';

import { TICKET } from './fixtures/ticket-management.test-fixtures';
import { renderPrintableTickets } from './print-tickets';

it('prints each ticket as plain text without interpreting markup', () => {
  const target = document.implementation.createHTMLDocument();
  renderPrintableTickets(target, [
    { ...TICKET, holderName: '<img src=x>' },
    { ...TICKET, id: 'second-ticket' },
  ]);
  expect(target.querySelectorAll('section')).toHaveLength(2);
  expect(target.querySelector('img')).toBeNull();
  expect(target.body.textContent).toContain('<img src=x>');
  expect(target.body.textContent).toContain('second-ticket');
});
