import { STATES } from './states.js';

/** What the design needs to open one page or state. */
export interface DesignTarget {
  readonly page?: string;
  readonly ev?: string;
  readonly who?: string;
  readonly start?: string;
  readonly status?: string;
  readonly mode?: string;
  readonly me?: string;
}

export const DESIGN_BASE = '/design';

const EVENT_PAGES = new Set(['event']);
const PLACE_PAGES = new Set(['venue', 'host', 'artist']);
const PLAIN_PAGES = new Set([
  'home',
  'explore',
  'search',
  'hosts',
  'tickets',
  'claim',
  'login',
  'setup',
  'profile',
  'saved',
  'settings',
  'help',
  'app',
  'about',
  'privacy',
  'terms',
  'refunds',
  'missing',
  'offline',
  'error',
]);

/** `/design/lamp` opens a named state; `/design/event/laser` opens one event, venue, host or artist. */
export function resolveDesign(segments: readonly string[]): DesignTarget | null {
  const [name, id, extra] = segments;
  if (name === undefined || extra !== undefined) return null;
  if (id === undefined) {
    if (Object.hasOwn(STATES, name)) return STATES[name] ?? null;
    if (name === 'signed-out') return { page: 'home', me: 'out' };
    return PLAIN_PAGES.has(name) ? { page: name } : null;
  }
  if (EVENT_PAGES.has(name)) return { ev: id };
  if (PLACE_PAGES.has(name)) return { page: name, who: id };
  return null;
}

/** The address for a page reached by clicking around. */
export function designPath(page: string, detail: unknown): string {
  if (typeof detail === 'string' && PLACE_PAGES.has(page)) {
    return `${DESIGN_BASE}/${page}/${encodeURIComponent(detail)}`;
  }
  if (EVENT_PAGES.has(page) && typeof detail === 'object' && detail !== null && 'ev' in detail) {
    return `${DESIGN_BASE}/event/${encodeURIComponent(String(detail.ev))}`;
  }
  return `${DESIGN_BASE}/${page}`;
}

interface DesignLink {
  readonly name: string;
  readonly label: string;
}

export interface DesignGroup {
  readonly title: string;
  /** The real address these screens belong to, or why there is none yet. */
  readonly real: string;
  readonly links: readonly DesignLink[];
}

const group = (title: string, real: string, links: Record<string, string>): DesignGroup => ({
  title,
  real,
  links: Object.entries(links).map(([name, label]) => ({ name, label })),
});

/** Every page and state, in the order a guest meets them. */
export const DESIGN_GROUPS: readonly DesignGroup[] = [
  group('Home', '/', { home: 'Home', 'signed-out': 'Home, logged out' }),
  group('Explore', '/explore', {
    explore: 'Explore',
    'explore-load': 'Loading',
    'explore-empty': 'No events match',
    'explore-err': 'Could not load',
  }),
  group('Search', '/search', {
    search: 'Search',
    'search-res': 'Results',
    'search-none': 'Nothing found',
  }),
  group('Hosts and venues', '/hosts, /venue/[id], /host/[id]', {
    hosts: 'Hosts and venues',
    venue: 'Venue',
    host: 'Host',
  }),
  group('Artist', 'No page or server support yet', { artist: 'Artist' }),
  group('Event', '/event/[id]', {
    lamp: 'Red Lamp',
    'ev-room': 'Red Room',
    'ev-signal': 'No Signal',
    'ev-midnight': 'Midnight Club',
    'ev-eclipse': 'Eclipse',
    'ev-neon': 'Neon District',
    'ev-afro': 'House of Afro',
    'ev-aqua': 'Aqua Sundays, free',
    'ev-laser': 'Laser Church',
    'ev-gold': 'Gold Rush, guestlist',
    'ev-disco': 'Disco Inferno',
    soldout: 'Sold out',
    private: 'Private, needs a code',
    cancelled: 'Cancelled',
    ended: 'Ended',
    postponed: 'Postponed',
    paused: 'Sales paused',
    soon: 'Not on sale yet',
    held: 'All tickets held by others',
    noposter: 'No poster',
    'link-preview': 'Picture for shared links',
  }),
  group('Buying', '/checkout/[id], /confirmation/[id]', {
    tiers: 'Choose tickets',
    'tiers-signal': 'Choose tickets, No Signal',
    'tiers-afro': 'Choose tickets, House of Afro',
    'tiers-disco': 'Choose tickets, Disco Inferno',
    extras: 'Ticket extras',
    pay: 'Checkout',
    checking: 'Still checking your payment',
    failed: 'Payment failed',
    going: 'You’re going',
    'going-neon': 'You’re going, Neon District',
    wait: 'Waitlist',
    offer: 'A waitlist ticket is free',
    'offer-gone': 'Waitlist offer ended',
  }),
  group('Guestlist and tables', 'No page or server support yet', {
    guest: 'Ask for a guestlist spot',
    sent: 'Request sent',
    tables: 'VIP tables',
  }),
  group('Tickets', '/tickets, /ticket-transfer/[id]', {
    tickets: 'My tickets',
    past: 'Past',
    'tickets-none': 'Empty',
    pass: 'One ticket',
    qr: 'QR code',
    send: 'Send a ticket',
    friends: 'Pick a friend',
    send4: 'Send one of several',
    'offer-ticket': 'Waitlist ticket ready',
    moved: 'Start time changed',
    'moved-off': 'Night postponed',
    claim: 'Claim a ticket',
    'claim-gone': 'Already claimed',
    'refund-ask': 'Ask for a refund',
    'refund-asked': 'Refund request sent',
    'refund-done': 'Refund request answered',
    refund: 'Refund approved, money on its way',
    'refund-closed': 'Too late to ask for a refund',
    invoice: 'Invoice (no server support yet)',
  }),
  group('Log in', '/login, /signup, /forgot-password, /reset-password', {
    login: 'Log in',
    'login-pw': 'Password',
    signup: 'Sign up',
    code: 'Enter code',
    forgot: 'Forgot password',
    reset: 'New password',
  }),
  group('First-time setup', '/onboarding, /verify-email', {
    'setup-name': 'Your name',
    'setup-dob': 'Your birthday',
    'setup-phone': 'Your phone number',
    'setup-code': 'Phone code',
    'setup-likes': 'What you’re into',
    verify: 'Verify your email',
    'verify-code': 'Email code',
  }),
  group('Account', '/profile, /profile/saved, /help', {
    profile: 'Profile',
    saved: 'Saved',
    'saved-none': 'Saved, empty',
    'set-profile': 'Settings, profile',
    'set-privacy': 'Settings, privacy',
    'set-notif': 'Settings, notifications (no server support yet)',
    'set-account': 'Settings, account',
    'set-phone': 'Settings, change phone',
    help: 'Help',
  }),
  group('Everything else', '/app, /about, /privacy, /terms, error pages', {
    app: 'The app',
    'app-end': 'The app, last part',
    about: 'About',
    privacy: 'Privacy',
    terms: 'Terms',
    refunds: 'Refunds (new page)',
    missing: 'Page not found',
    offline: 'No internet',
    error: 'Something went wrong',
  }),
];
