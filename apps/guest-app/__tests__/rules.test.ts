import { isAdult, isEmail, readDate, typeDate, typePhone } from '@/data/account';
import { problemWith } from '@/data/codes';
import { eventFor } from '@/data/event';
import { extraLines, extrasOf } from '@/data/extras';
import { canAdd, feesOn, MAX_ORDER } from '@/data/limits';
import { GOING, shownOf } from '@/data/people';
import { askable, passValues } from '@/data/refunds';

describe('ticket limits', () => {
  it('allows 10 tickets in an order and no more', () => {
    expect(MAX_ORDER).toBe(10);
    expect(canAdd({ price: 899 }, 9, 9)).toBe(true);
    expect(canAdd({ price: 899 }, 10, 10)).toBe(false);
    expect(canAdd({ price: 899 }, 0, 10)).toBe(false);
  });
  it('gives one free ticket each', () => {
    expect(canAdd({ price: 0 }, 0, 0)).toBe(true);
    expect(canAdd({ price: 0 }, 1, 1)).toBe(false);
  });
  it('stops at what is left', () => {
    expect(canAdd({ price: 2499, left: 3 }, 3, 3)).toBe(false);
  });
});

describe('prices', () => {
  it('adds fees that sum to their parts', () => {
    expect(feesOn(1798)).toEqual({ total: 106, fee: 90, gst: 16 });
    expect(feesOn(0).total).toBe(0);
  });
  it('puts extras on the bill', () => {
    expect(extraLines('signal', { cloakroom: 2 })).toEqual([{ n: '2 Cloakroom', v: 200 }]);
    expect(extrasOf('lamp')).toHaveLength(0);
  });
  it('finds an event from a link', () => {
    expect(eventFor('gold')).toMatchObject({ name: 'Gold Rush' });
    expect(eventFor('no such event')).toMatchObject({ name: 'Red Lamp' });
  });
});

describe('refund requests', () => {
  it('shares a discount across passes without losing a rupee', () => {
    const shares = passValues([899, 899, 1599], 3297);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(3297);
    expect(passValues([0, 0], 0)).toEqual([0, 0]);
  });
  it('leaves out passes that were sent or already refunded', () => {
    expect(askable(4, { 2: true }, { 3: true })).toEqual([1, 4]);
  });
});

describe('sign up', () => {
  it('knows an email', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
  });
  it('reads dates day first and refuses days that do not exist', () => {
    expect(typeDate('09042001')).toBe('09/04/2001');
    expect(readDate('09/04/2001')?.getMonth()).toBe(3);
    expect(readDate('31/02/2001')).toBeNull();
  });
  it('lets people in on their 18th birthday, not the day before', () => {
    const born = new Date(2008, 11, 28);
    expect(isAdult(born, new Date(2026, 11, 28))).toBe(true);
    expect(isAdult(born, new Date(2026, 11, 27))).toBe(false);
  });
  it('keeps a ten digit phone number', () => {
    expect(typePhone('+91 98765 43210')).toBe('98765 43210');
  });
});

describe('promo codes', () => {
  it('accepts codes that work', () => {
    expect(problemWith('redlamp10')).toBeNull();
    expect(problemWith('KABIR', true)).toBeNull();
  });
  it('says why a code is refused', () => {
    expect(problemWith('NEHA20')?.title).toBe('This code has expired');
    expect(problemWith('KABR')?.title).toBe('That code isn’t right');
    expect(problemWith('REDLAMP10', true)?.text).toBe('It’s for tickets only.');
  });
});

describe("who's going", () => {
  it('shows eight people and "More", then everyone', () => {
    expect(shownOf(GOING, false)).toHaveLength(8);
    expect(shownOf(GOING, true)).toEqual(GOING);
  });
  it('leaves "More" out when it would hide only one person', () => {
    expect(shownOf(GOING.slice(0, 9), false)).toHaveLength(9);
  });
});
