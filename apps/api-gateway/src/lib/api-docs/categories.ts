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
  /** Short glyph shown on the card. */
  icon: string;
  /** Accent colour for the card and the Swagger page header. */
  accent: string;
  /** Whether routes need a signed-in session unless listed as public. */
  authenticated: boolean;
  match: (path: string) => boolean;
}

const startsWithAny =
  (...prefixes: string[]) =>
  (path: string) =>
    prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

export const API_DOCS_CATEGORIES: readonly ApiDocsCategory[] = [
  {
    slug: 'guest',
    title: 'Guest',
    description:
      'Discovery, checkout, payments, RSVP, wallet, tickets and transfers, waitlist, social, saved events, notifications and support for guests.',
    icon: 'G',
    accent: '#7c3aed',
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
  },
  {
    slug: 'partner',
    title: 'Partner',
    description:
      'Organizations, venues, events, ticket tiers, partnerships, promoters, referral links, analytics, finance, payouts and partner onboarding.',
    icon: 'P',
    accent: '#0ea5e9',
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
  },
  {
    slug: 'admin',
    title: 'Admin',
    description:
      'Platform console: onboarding review, orders, refunds, reconciliation, payouts, disputes, support desk, moderation, settings and exports.',
    icon: 'A',
    accent: '#f97316',
    authenticated: true,
    match: startsWithAny('/admin'),
  },
  {
    slug: 'door',
    title: 'Door & Scanner',
    description:
      'Door codes and sessions, scanner devices, check-ins, door sales, walk-ins, cover wallets, offline manifest and live door stats.',
    icon: 'D',
    accent: '#10b981',
    authenticated: true,
    match: startsWithAny('/door', '/door-codes', '/cover-wallets'),
  },
  {
    slug: 'auth',
    title: 'Auth',
    description:
      'Sign up, log in and out, sessions and refresh, password reset and change, OTP, guest email-code sign-in and one-time guest phone verification, and invitations addressed to the signed-in user.',
    icon: 'K',
    accent: '#e11d48',
    authenticated: false,
    match: startsWithAny('/auth'),
  },
  {
    slug: 'system',
    title: 'System',
    description: 'Health, version and readiness probes, and payment-provider webhooks.',
    icon: 'S',
    accent: '#64748b',
    authenticated: false,
    match: startsWithAny('/internal', '/webhooks'),
  },
];

export const OTHER_CATEGORY: ApiDocsCategory = {
  slug: 'other',
  title: 'Other',
  description: 'Routes not yet assigned to a category.',
  icon: '?',
  accent: '#a3a3a3',
  authenticated: true,
  match: () => true,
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
  '/auth/refresh',
  '/auth/otp',
  '/auth/email-otp',
  '/auth/guest/signup',
);

/**
 * Routes inside a public category (Auth) that nevertheless need a session, so
 * the reference shows the lock and the 401/403 responses.
 */
const SESSION_PATHS = startsWithAny('/auth/phone');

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
  'POST /auth/guest/signup/otp/send': {
    summary: 'Send a registration code by email or SMS (guest)',
    description: `${GUEST_ONLY} Step 1 of passwordless guest registration. \`{method:'email', email}\` emails a 6-digit code (valid 10 minutes); \`{method:'phone', phoneNumber}\` texts one to an E.164 number (valid 5 minutes). 5 attempts per code; a new send replaces the previous code.`,
    responses: {
      '409': 'Email or phone number already has an account (sign in instead)',
      '503': 'Code delivery is not available (e.g. no SMS provider)',
    },
  },
  'POST /auth/guest/signup': {
    summary: 'Create a guest account with the registration code (guest)',
    description: `${GUEST_ONLY} Step 2. Send the code with \`displayName\` and either \`email\` (\`method:'email'\`) or \`phoneNumber\` (\`method:'phone'\`), never both. Creates a guest account with no password, marks the proven channel verified and returns a session (201, same body as /auth/login, plus the session cookie). Afterwards the guest signs in with an email code, Google or Apple.`,
    responses: {
      '400': 'Invalid or expired code',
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

export function isPublicPath(url: string): boolean {
  return PUBLIC_PATHS(stripApiPrefix(url));
}

export function isSessionPath(url: string): boolean {
  return SESSION_PATHS(stripApiPrefix(url));
}

export function routeNote(method: string, url: string): ApiDocsRouteNote | undefined {
  return ROUTE_NOTES[`${method.toUpperCase()} ${stripApiPrefix(url)}`];
}
