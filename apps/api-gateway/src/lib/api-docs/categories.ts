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
      'Sign up, log in and out, sessions and refresh, password reset and change, OTP, and invitations addressed to the signed-in user.',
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
);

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
