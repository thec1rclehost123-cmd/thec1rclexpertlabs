import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeaturedRing, placeOnRing } from './FeaturedRing';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

const events: ExploreEvent[] = Array.from({ length: 5 }, (_, index) => ({
  id: String(index),
  slug: `event-${String(index)}`,
  title: `Event ${String(index)}`,
  category: 'Music',
  image: '',
  startsAt: '2026-12-01T18:00:00Z',
  venueId: null,
  venueSlug: null,
  venue: 'Venue',
  city: 'Pune',
  cityKey: 'pune',
  price: null,
  isFree: true,
  availability: 'available',
  availableQuantity: 10,
}));
let frame: FrameRequestCallback | undefined;
let reducedMotion = false;
const run = (time: number) => {
  act(() => {
    const next = frame;
    frame = undefined;
    next?.(time);
  });
};
const placeOf = (card: HTMLElement) => Number(card.style.getPropertyValue('--place'));

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('reduce') ? reducedMotion : true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe() {
        this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      disconnect() {
        /* No native observer resources. */
      }
    },
  );
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    }),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  reducedMotion = false;
  frame = undefined;
});

describe('FeaturedRing', () => {
  it('measures places the short way round', () => {
    expect(placeOnRing(0, 0, 14)).toBe(0);
    expect(placeOnRing(13, 0, 14)).toBe(-1);
    expect(placeOnRing(1, 15, 14)).toBe(0);
  });

  it('turns at 3.45 degrees a second and keeps event destinations', () => {
    render(<FeaturedRing events={events} />);
    const card = screen.getByRole('link', { name: /^Event 2, / });
    expect(card).toHaveAttribute('href', '/event/event-2');
    run(1_000);
    run(1_100);
    expect(placeOf(card)).toBeCloseTo(2 - 0.1 * (3.45 / 27.47), 3);
  });

  it('repeats the real events and hides the repeats from assistive technology', () => {
    const { container } = render(<FeaturedRing events={events} />);
    const copies = container.querySelectorAll('a[href="/event/event-0"]');
    expect(copies).toHaveLength(3);
    expect(copies[0]).not.toHaveAttribute('aria-hidden');
    expect(copies[1]).toHaveAttribute('aria-hidden', 'true');
    expect(copies[1]).toHaveAttribute('tabindex', '-1');
    expect(screen.getAllByRole('link')).toHaveLength(5);
  });

  it('stays still for reduced motion, and when that cannot be read', () => {
    reducedMotion = true;
    const { unmount } = render(<FeaturedRing events={events} />);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    unmount();
    vi.stubGlobal('matchMedia', undefined);
    render(<FeaturedRing events={events} />);
    expect(screen.getAllByRole('link')).toHaveLength(5);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('stands one or two nights side by side without repeats', () => {
    const { container } = render(<FeaturedRing events={events.slice(0, 2)} />);
    expect(container.querySelectorAll('a')).toHaveLength(2);
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('does not open a night when the guest was dragging', () => {
    const { container } = render(<FeaturedRing events={events} />);
    const card = screen.getByRole('link', { name: /^Event 0, / });
    const ring = container.firstElementChild;
    if (!ring) throw new Error('no ring');
    const send = (type: string, clientX: number) =>
      ring.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0, clientX }));
    send('pointerdown', 200);
    send('pointermove', 100);
    send('pointerup', 100);
    const click = createEvent.click(card);
    fireEvent(card, click);
    expect(click.defaultPrevented).toBe(true);
    expect(placeOf(card)).not.toBe(0);
  });
});
