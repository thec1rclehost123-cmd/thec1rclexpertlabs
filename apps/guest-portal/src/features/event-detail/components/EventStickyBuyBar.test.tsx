import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventStickyBuyBar } from './EventStickyBuyBar';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('EventStickyBuyBar', () => {
  it('steps aside while the ticket panel is on screen and returns afterwards', () => {
    let notify: (isIntersecting: boolean) => void = () => undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
          notify = (isIntersecting) => {
            const target = document.getElementById('ticket-options');
            if (target) callback([{ isIntersecting, target }]);
          };
        }
        observe() {
          return undefined;
        }
        disconnect() {
          return undefined;
        }
      },
    );

    render(
      <>
        <section id="ticket-options" />
        <EventStickyBuyBar accentTone="pink" href="/checkout/neon-nights" label="Buy tickets" />
      </>,
    );
    expect(screen.getByRole('link', { name: 'Buy tickets' })).toBeInTheDocument();

    act(() => {
      notify(true);
    });
    expect(screen.queryByRole('link', { name: 'Buy tickets' })).not.toBeInTheDocument();

    act(() => {
      notify(false);
    });
    expect(screen.getByRole('link', { name: 'Buy tickets' })).toBeInTheDocument();
  });
});
