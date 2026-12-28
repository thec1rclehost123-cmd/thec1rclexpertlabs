/**
 * ─── API reference categories ─────────────────────────────────────────────────
 * Each category is one card on `/docs` and one OpenAPI document. A route joins
 * the first category whose `match` accepts its path (without `/api/v2`), so the
 * order below matters: specific prefixes (`/admin`, `/door`) come before the
 * broad partner/guest ones. A route nothing matches lands in `other`, which is
 * only shown when it has routes — a new route family therefore still appears
 * in the reference until it is given a proper home here.
 */

export interface ApiDocsCategory {
  slug: string;
  title: string;
  description: string;
  /** Outline drawn on the card: SVG path data in a 24×24 box. */
  icon: string;
  /** Whether routes need a signed-in session unless listed as public. */
  authenticated: boolean;
  match: (path: string) => boolean;
  /**
   * Section → the paths it holds, in display order. The longest matching path
   * wins, so `events/ticket-tiers` can leave the `events` section. Params are
   * left out: `/events/:eventId/ticket-tiers` is `events/ticket-tiers`. A path
   * listed nowhere gets a section named after its first word.
   */
  groups: Readonly<Record<string, readonly string[]>>;
}

const startsWithAny =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

export const API_DOCS_CATEGORIES: readonly ApiDocsCategory[] = [
  {
    slug: 'guest',
    title: 'Guest',
    icon: 'M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14 6v12',
    description: 'Everything the guest app uses: find events, buy tickets and manage them.',
    authenticated: true,
    match: startsWithAny(
      '/public',
      '/profile',
      '/checkout',
      '/payments',
      '/rsvp',
      '/orders',
      '/wallet',
      '/tickets',
      '/ticket-transfers',
      '/waitlist',
      '/event-cover',
      '/social',
      '/saved-events',
      '/follows',
      '/notifications',
      '/support',
      '/leaderboard',
    ),
    groups: {
      'Browse events and venues': ['public'],
      'Checkout and payments': ['checkout', 'payments', 'rsvp', 'orders'],
      'Wallet and tickets': ['wallet', 'tickets', 'ticket-transfers'],
      'Event cover': [
        'event-cover',
        'wallet/event-covers',
        'wallet/event-cover-redemption-challenges',
      ],
      Waitlist: ['waitlist'],
      'Profile and onboarding': ['profile'],
      Social: ['social', 'follows', 'saved-events', 'leaderboard'],
      Notifications: ['notifications'],
      Support: ['support'],
    },
  },
  {
    slug: 'partner',
    title: 'Partner',
    icon: 'M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h3a1 1 0 0 1 1 1v10M3 21h18M8 8h4M8 12h4M8 16h4',
    description: 'For venues, hosts and promoters: events, tickets, partnerships and payouts.',
    authenticated: true,
    match: startsWithAny(
      '/organizations',
      '/venues',
      '/events',
      '/partnerships',
      '/promoters',
      '/promoter-candidates',
      '/promoter-connections',
      '/promoter-assignments',
      '/referral-links',
      '/invitations',
      '/onboarding',
    ),
    groups: {
      Onboarding: ['onboarding'],
      'Organization and team': [
        'organizations',
        'access',
        'members',
        'invitations',
        'partner-settings',
        'partner-profile-media',
        'search',
      ],
      Events: ['events', 'event-draft', 'social-events', 'poster'],
      'Tickets and pricing': [
        'events/ticket-tiers',
        'events/ticket-addons',
        'events/table-packages',
        'events/tiers',
        'events/cover-policy',
      ],
      'Event codes and invitations': [
        'events/access-codes',
        'events/access-invitations',
        'events/promo-codes',
        'events/door-codes',
      ],
      Venues: ['venues', 'venue-events', 'venue-overview', 'venue-analytics'],
      'Venue calendar and slots': [
        'venues/calendar',
        'venues/availability',
        'venues/slot-requests',
        'slot-requests',
      ],
      Partnerships: ['partnerships', 'discover-partners', 'partner-profiles'],
      Promoters: [
        'promoters',
        'promoter-candidates',
        'promoter-connections',
        'promoter-assignments',
        'referral-links',
        'events/promoters',
        'events/promoter-assignments',
        'events/promoter-candidates',
        'events/promoter-analytics',
        'events/referral-links',
      ],
      'Analytics and marketing': [
        'analytics',
        'events/analytics',
        'events/comparison',
        'leaderboard',
        'marketing',
      ],
      'Finance and payouts': ['finance', 'payouts', 'bank-accounts', 'disputes'],
      Notifications: ['notifications'],
    },
  },
  {
    slug: 'admin',
    title: 'Admin',
    icon: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4',
    description: 'For the C1RCLE team: reviews, orders, refunds, payouts and support.',
    authenticated: true,
    match: startsWithAny('/admin'),
    groups: {
      'Onboarding review': ['onboarding'],
      'Events and venues': [
        'events',
        'venues',
        'hosts',
        'organizations',
        'external-venue-requests',
      ],
      'Orders and tickets': [
        'orders',
        'tickets',
        'ticket-transfers',
        'complimentary-allocations',
        'complimentary-claims',
        'events/complimentary-allocations',
        'lookup',
      ],
      'Refunds and disputes': ['refunds', 'disputes', 'chargebacks'],
      'Payouts and reconciliation': ['payouts', 'reconciliation'],
      Promoters: ['promoters', 'promoter-links', 'promotions'],
      'Support desk': ['support'],
      Users: ['users'],
      'Admins and approvals': ['admins', 'proposals'],
      Platform: ['analytics', 'audit', 'settings', 'communications'],
    },
  },
  {
    slug: 'door',
    title: 'Door & Scanner',
    icon: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M7 12h10',
    description: 'For the scanner app: check guests in, sell at the door and work offline.',
    authenticated: true,
    match: startsWithAny('/door', '/door-codes', '/cover-wallets'),
    groups: {
      'Door codes, sessions and devices': [
        'door-codes',
        'sessions',
        'devices',
        'heartbeat',
        'events',
      ],
      'Check-in': ['check-ins', 'guests', 'lookup', 'override', 'staff-deny'],
      'Door sales': ['ticket-sale', 'walk-in', 'dine-in', 'sales', 'ticket-addons'],
      'Cover wallets': ['cover-wallets', 'wallet-qr', 'wallet-charge'],
      'Offline mode': ['offline-manifest', 'offline-sync'],
      Reports: ['stats', 'attendance-report'],
    },
  },
  {
    slug: 'auth',
    title: 'Auth',
    icon: 'M14 10a4 4 0 1 1-4-4 4 4 0 0 1 4 4zM13 13l7 7M17 17l2-2',
    description: 'Sign up, log in, reset a password and verify an email or phone.',
    authenticated: false,
    match: startsWithAny('/auth'),
    groups: {
      'Log in': ['login', 'google', 'apple', 'callback', 'email-otp'],
      'Sign up': ['signup', 'partner', 'guest', 'otp'],
      Session: ['session', 'refresh', 'logout'],
      Password: ['change-password', 'forgot-password', 'reset-password'],
      'Phone verification': ['phone'],
      Invitations: ['invitations'],
    },
  },
  {
    slug: 'system',
    title: 'System',
    icon: 'M3 12h4l3 7 4-14 3 7h4',
    description: 'Health checks and payment webhooks.',
    authenticated: false,
    match: startsWithAny('/internal', '/webhooks'),
    groups: { Health: ['internal'], Webhooks: ['webhooks'] },
  },
];

export const OTHER_CATEGORY: ApiDocsCategory = {
  slug: 'other',
  title: 'Other',
  icon: 'M12 17h.01M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7',
  description: 'Routes not yet assigned to a category.',
  authenticated: true,
  match: () => true,
  groups: {},
};

/**
 * Routes callable without a session. Shown without a lock in Swagger UI. The
 * route itself decides who may call it; this only affects the reference.
 */
const PUBLIC_PATHS = startsWithAny(
  '/public',
  '/internal',
  '/webhooks',
  '/leaderboard',
  '/auth/signup',
  '/auth/partner/signup',
  '/auth/login',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/otp',
  '/auth/email-otp',
  '/auth/guest/signup',
);

/**
 * Routes under a public prefix that nevertheless need a session, so the
 * reference shows the lock and the 401/403 responses.
 */
const SESSION_PATHS = startsWithAny(
  '/auth/phone',
  '/auth/session',
  '/auth/refresh',
  '/auth/logout',
  '/auth/change-password',
  '/auth/invitations',
  '/public/ticket-access-codes',
);

export interface ApiDocsRouteNote {
  summary: string;
  description?: string;
  /** Status → description, for responses beyond the generic set. */
  responses?: Record<string, string>;
}

const GUEST_ONLY =
  'Guest panel only. Partner and admin accounts behave exactly as before and cannot use this route.';

/** Hand-written notes for routes whose behaviour the request schema alone cannot convey. */
const ROUTE_NOTES: Record<string, ApiDocsRouteNote> = {
  'GET /admin/lookup': {
    summary: 'Find a venue, event, host, user or order',
    description:
      'Type part of a name: `sky bar` finds the venue "Sky Bar Mumbai". Capitals, accents, punctuation and word order do not matter, and adding the city narrows venues (`sky bar mumbai`). Users are also found by email (`guest@example.com`). Orders need the full booking reference (`C1-1A2B3-C4D5E-6F7A8-B9C0D`) or the order ID. An exact ID finds any record: also tickets, refunds, payouts, proposals, onboarding applications, support tickets, disputes, promotions and discrepancies, and a payment ID finds its order. Up to 20 matches per type are returned; `hint` says what to type when nothing was found or more matches may exist.',
  },
  'POST /auth/guest/signup/check': {
    summary: 'Check that registration details are free (guest)',
    description: `${GUEST_ONLY} Step 1 of passwordless guest registration. \`{email, phoneNumber}\` (both required) answers 200 when neither has an account. It sends nothing: the client then has Firebase phone sign-in (GCP Identity Platform) text and check the code.`,
    responses: {
      '409':
        'Email or phone number already has an account (sign in instead); `fieldErrors` names which',
    },
  },
  'POST /auth/guest/signup': {
    summary: 'Create a guest account with a verified phone (guest)',
    description: `${GUEST_ONLY} Step 2. Send \`displayName\`, the same \`email\` and \`phoneNumber\`, and as \`proofToken\` the Firebase ID token issued for that number. Creates a guest account with no password, marks the phone verified (the email stays unverified) and returns a session (201, same body as /auth/login, plus the session cookie). Afterwards the guest signs in with an email code, Google or Apple.`,
    responses: {
      '400': 'The proof token is invalid, expired or for another number',
      '409': 'Email or phone number already has an account',
    },
  },
  'POST /auth/phone/otp/send': {
    summary: 'Send a phone verification code (guest)',
    description: `${GUEST_ONLY} Sends a 6-digit SMS code (valid 5 minutes, 5 attempts) to an E.164 number for the signed-in guest. Verification happens once per account; the phone is never a sign-in method. Partner/admin sessions get 403 and no SMS is sent.`,
    responses: {
      '403': 'Not a guest account',
      '409': 'Phone number already verified',
      '503': 'Phone verification is not available yet (no SMS provider)',
    },
  },
  'POST /auth/phone/otp/verify': {
    summary: 'Verify the phone code and attach the number (guest)',
    description: `${GUEST_ONLY} Checks the code and attaches the number to the signed-in guest. Returns the updated session; \`user.phoneNumber\` is only ever reported once verified. Every code failure (wrong, expired, too many attempts) is one 400 "Invalid or expired code.".`,
    responses: {
      '400': 'Invalid or expired code, or invalid phone number',
      '403': 'Not a guest account',
      '409': 'Already verified, or number linked to another account',
      '503': 'Phone verification is not available yet (no SMS provider)',
    },
  },
  'POST /auth/email-otp/send': {
    summary: 'Email a sign-in code (guest)',
    description: `${GUEST_ONLY} Emails a 6-digit sign-in code (valid 10 minutes, 5 attempts) to an existing guest account. Always answers the same generic acknowledgement, whether the address is a guest, a partner/admin (no email is sent) or unknown.`,
  },
  'POST /auth/email-otp/sign-in': {
    summary: 'Sign in with an emailed code (guest)',
    description: `${GUEST_ONLY} Exchanges the emailed code for a session (same body as /auth/login, plus the session cookie). A wrong or expired code, an unknown address and a partner/admin address all get the same 400 "Invalid or expired code.".`,
    responses: { '400': 'Invalid or expired code' },
  },
};

export const API_PREFIX = '/api/v2';

export function stripApiPrefix(url: string): string {
  return url.startsWith(API_PREFIX) ? url.slice(API_PREFIX.length) || '/' : url;
}

export function categorize(url: string): ApiDocsCategory {
  const path = stripApiPrefix(url);
  return API_DOCS_CATEGORIES.find((category) => category.match(path)) ?? OTHER_CATEGORY;
}

/** The section of its category's page a route belongs to. */
export function groupFor(url: string, category: ApiDocsCategory): string {
  const segments = stripApiPrefix(url)
    .split('/')
    .filter((segment) => segment !== '' && !segment.startsWith(':'));
  if (['admin', 'auth', 'door'].includes(segments[0] ?? '') && segments.length > 1) {
    segments.shift();
  }
  // Most partner routes share the `/organizations/:organizationId` prefix.
  if (category.slug === 'partner' && segments[0] === 'organizations' && segments.length > 1) {
    segments.shift();
  }
  for (let length = segments.length; length > 0; length -= 1) {
    const path = segments.slice(0, length).join('/');
    const group = Object.entries(category.groups).find(([, paths]) => paths.includes(path));
    if (group) return group[0];
  }
  const name = (segments[0] ?? category.title).replace(/[-_.]+/g, ' ');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function isPublicPath(url: string): boolean {
  return PUBLIC_PATHS(stripApiPrefix(url));
}

export function isSessionPath(url: string): boolean {
  return SESSION_PATHS(stripApiPrefix(url));
}

export function routeNote(method: string, url: string): ApiDocsRouteNote | undefined {
  return ROUTE_NOTES[`${method.toUpperCase()} ${stripApiPrefix(url)}`];
}
