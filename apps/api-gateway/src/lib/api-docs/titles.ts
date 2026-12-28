import { stripApiPrefix } from './categories.js';

/**
 * ─── Endpoint titles ──────────────────────────────────────────────────────────
 * A plain-English title for any route, worked out from its method and path, so
 * a new endpoint reads well in `/docs` without anyone writing documentation:
 *
 *   GET  /events/:eventId/access-codes  → List access codes of an event
 *   POST /partnerships/:id/approve      → Approve a partnership
 *
 * Where the path alone would mislead, `TITLES` below has the exact wording.
 */

/** Keyed by `METHOD path`. A test fails when a key no longer matches a route. */
export const TITLES: Readonly<Record<string, string>> = {
  // Guest
  'POST /checkout/holds': 'Hold tickets for checkout',
  'POST /checkout/quote': 'Get the price for selected tickets',
  'POST /payments/attempts': 'Start a payment',
  'POST /payments/attempts/:holdId/reconcile': 'Recover a payment after a page refresh',
  'POST /payments/:id/verify': 'Confirm a payment',
  'POST /follows': 'Follow a host, venue or promoter',
  'DELETE /follows/:targetType/:targetId': 'Stop following',
  'GET /follows/:targetType/:targetId/status': 'Check if I follow this',
  'GET /follows/me': 'List who I follow',
  'GET /notifications/me': 'List my notifications',
  'POST /notifications/me/read': 'Mark notifications as read',
  'POST /notifications/me/read-all': 'Mark all notifications as read',
  'GET /notifications/me/unread-count': 'Count my unread notifications',
  'GET /profile/onboarding': 'Get my onboarding answers',
  'PUT /profile/onboarding': 'Save my onboarding answers',
  'GET /profile/onboarding/status': 'Check if my onboarding is complete',
  'POST /profile/onboarding/phone': 'Verify my phone during onboarding',
  'GET /public/discovery': 'Get the discovery page',
  'GET /public/search': 'Search events, hosts and venues',
  'GET /public/promoter-links/:handle/:slug': 'Open a promoter link',
  'POST /public/promoter-links/click': 'Record a promoter link click',
  'PUT /saved-events/:eventId': 'Save or unsave an event',
  'GET /saved-events/:eventId': 'Check if I saved an event',
  'PUT /social/blocks/:userId': 'Block or unblock a user',
  'POST /social/reports/:userId': 'Report a user',
  'GET /social/events/:eventId/guestlist': 'Get the guest list of an event',
  'PUT /social/events/:eventId/visibility': 'Show or hide me on a guest list',
  'GET /social/privacy': 'Get my privacy settings',
  'PUT /social/privacy': 'Update my privacy settings',
  'GET /social/profiles/:userId': "Get another guest's profile",
  'POST /support/tickets/:ticketId/messages': 'Send a message on a support ticket',
  'GET /tickets/:id/management': 'Get what I can do with a ticket',
  'POST /tickets/:id/refund-review': 'Ask for a refund review of a ticket',
  'POST /tickets/:id/transfers': 'Transfer a ticket to someone',
  'GET /waitlist': 'List my waitlist entries',
  'POST /waitlist': 'Join a waitlist',
  'GET /waitlist/:entryId': 'Get a waitlist entry',
  'DELETE /waitlist/:entryId': 'Leave a waitlist',
  'POST /waitlist/:entryId/accept': 'Accept a waitlist offer',
  'GET /wallet': 'Get my wallet',
  // Partner
  'POST /events/:eventId/lifecycle': 'Change the stage of an event',
  'GET /events/:eventId/comparison': 'Compare an event with others',
  'GET /events/:eventId/previews': 'Preview an event before publishing',
  'POST /events/:eventId/tiers/:tierId/waitlist/offer-next': 'Offer a ticket to the next in line',
  'GET /onboarding/me': 'Get my onboarding application',
  'GET /onboarding/promoter-agreement': 'Get the promoter agreement text',
  'POST /onboarding/applications/:requestId/promoter-agreement/accept':
    'Accept the promoter agreement',
  'POST /onboarding/applications/:requestId/documents/upload-url':
    'Get a link to upload a document',
  'POST /onboarding/applications/:requestId/documents': 'Attach an uploaded document',
  'GET /events/:eventId/promoters/:promoterId/attributed-orders':
    "List a promoter's orders for an event",
  'POST /onboarding/verify-document': 'Check a document number',
  'POST /onboarding/verify-phone': 'Verify my phone for onboarding',
  'GET /organizations/:organizationId/access': 'Get what I can see and do in an organization',
  'POST /organizations/:organizationId/bank-accounts/:bankAccountId/default':
    'Make a bank account the default',
  'GET /organizations/:organizationId/discover-partners': 'Find new partners',
  'GET /organizations/:organizationId/search': 'Search in my organization',
  'POST /organizations/:organizationId/members': 'Add a team member',
  'PATCH /organizations/:organizationId/members/:userId': 'Update a team member',
  'DELETE /organizations/:organizationId/members/:userId': 'Remove a team member',
  'GET /organizations/:organizationId/members': 'List team members',
  'POST /organizations/:organizationId/invitations': 'Invite a team member',
  'GET /organizations/:organizationId/invitations': 'List team invitations',
  'POST /organizations/:organizationId/notifications/:notificationId/actions':
    'Take an action from a notification',
  'PATCH /organizations/:organizationId/notifications/:notificationId/read':
    'Mark a notification as read',
  'PATCH /organizations/:organizationId/notifications/read-all': 'Mark all notifications as read',
  'POST /organizations/:organizationId/partner-profile-media/upload-url':
    'Get a link to upload a profile image',
  'POST /organizations/:organizationId/poster/upload-url': 'Get a link to upload a poster',
  'POST /organizations/:organizationId/payouts': 'Request a payout',
  'POST /partnerships': 'Request a partnership',
  'POST /partnerships/:partnershipId/venue-share': "Set the venue's share",
  'POST /promoter-connections': 'Request a promoter connection',
  'GET /venues/:venueId/slot-requests/repair-dry-run': 'Check slot requests for problems',
  'POST /venues/:venueId/slot-requests': 'Ask a venue for a slot',
  'POST /venues/slot-requests/:slotRequestId/cancel-by-venue': 'Cancel a slot as the venue',
  'POST /venues/:venueId/calendar/availability': 'Add available time for a venue',
  'DELETE /venues/:venueId/calendar/availability/:availabilityId': 'Remove available time',
  'POST /venues/:venueId/calendar/blocks': 'Block time on a venue calendar',
  'DELETE /venues/:venueId/calendar/blocks/:blockId': 'Unblock time on a venue calendar',
  // Admin
  'GET /admin/audit': 'Get the audit log',
  'GET /admin/audit/export.csv': 'Export the audit log as CSV',
  'GET /admin/analytics': 'Get platform analytics',
  'GET /admin/lookup': 'Look up a record',
  'GET /admin/communications/email-deliveries/:aggregateId': 'Check if emails were delivered',
  'GET /admin/onboarding/applications/:requestId/documents/:label/read-url':
    'Get a link to view a document',
  'POST /admin/admins/:adminId/revoke': "Remove an admin's access",
  'POST /admin/events/:eventId/tiers/:tierId/waitlist/offer-next':
    'Offer a ticket to the next in line',
  'POST /admin/payouts/batch-run': 'Run a payout batch',
  'POST /admin/proposals': 'Propose an action that needs a second admin',
  'POST /admin/proposals/:proposalId/adjust-commission': 'Run an approved commission change',
  'POST /admin/proposals/:proposalId/freeze-payout': 'Run an approved payout freeze',
  'POST /admin/proposals/:proposalId/release-payout': 'Run an approved payout release',
  'POST /admin/proposals/:proposalId/post-financial-adjustment':
    'Run an approved financial adjustment',
  'POST /admin/proposals/:proposalId/provision-admin': 'Create an approved new admin',
  'POST /admin/proposals/:proposalId/update-admin-role': 'Run an approved admin role change',
  'POST /admin/refunds': 'Request a refund',
  'POST /admin/refunds/:refundRequestId/policy-remedy': 'Request a policy remedy for a refund',
  'GET /admin/settings/platform': 'Get platform settings',
  'PUT /admin/settings/platform': 'Update platform settings',
  'POST /admin/support/tickets/:ticketId/link': 'Link a support ticket to a record',
  'POST /admin/support/tickets/:ticketId/notes': 'Add a note to a support ticket',
  'POST /admin/support/tickets/:ticketId/priority': 'Change the priority of a support ticket',
  // Door
  'GET /door/check-ins/:checkInId': 'Get a check-in',
  'GET /door/events/:eventId/draft': 'Get your saved door draft',
  'PUT /door/events/:eventId/draft': 'Save your door draft',
  'DELETE /door/events/:eventId/draft': 'Delete your door draft',
  'POST /door/check-ins': 'Scan a ticket and let the guest in',
  'POST /door/check-ins/verify': 'Check a ticket without letting the guest in',
  'POST /door/check-ins/confirm': 'Confirm entry for a couple ticket',
  'POST /door/lookup': 'Look up a ticket at the door',
  'POST /door/guests/check-in': 'Check in a guest without a QR scan',
  'POST /door/override': 'Let in a guest whose scan was refused',
  'POST /door/staff-deny': 'Refuse entry without using the ticket',
  'POST /door/devices': 'Register a scanner device',
  'POST /door/sessions': 'Start a door session',
  'POST /door/heartbeat': 'Report that a device is still online',
  'POST /door/ticket-sale': 'Sell a ticket at the door',
  'POST /door/walk-in': 'Record a walk-in',
  'POST /door/dine-in': 'Record a dine-in',
  'POST /door/ticket-addons/redeem': 'Redeem a ticket add-on',
  'POST /door/wallet-qr': 'Read a cover wallet from its QR',
  'POST /door/wallet-charge': 'Charge an item to a cover wallet',
  'POST /door/offline-sync': 'Send check-ins made offline',
  'GET /door/offline-manifest': 'Download tickets for offline scanning',
  'GET /door/sales': 'List door sales',
  'GET /door/stats': 'Get live door stats',
  'GET /door/stats/stream': 'Stream live door stats',
  // Auth
  'POST /auth/login': 'Log in with email and password',
  'POST /auth/logout': 'Log out',
  'POST /auth/google': 'Log in with Google',
  'POST /auth/apple': 'Log in with Apple',
  'GET /auth/callback/google': 'Return from Google login',
  'GET /auth/callback/apple': 'Return from Apple login',
  'POST /auth/callback/apple': 'Return from Apple login (form post)',
  'POST /auth/signup': 'Sign up as a guest with a password',
  'POST /auth/partner/signup': 'Sign up as a partner',
  'POST /auth/otp/send': 'Send an email verification code',
  'POST /auth/otp/verify': 'Verify my email with the code',
  'GET /auth/session': 'Get my current session',
  'POST /auth/refresh': 'Refresh my session',
  'POST /auth/change-password': 'Change my password',
  'POST /auth/forgot-password': 'Email a password reset link',
  'POST /auth/reset-password': 'Set a new password from the reset link',
  'GET /auth/reset-password/:token': 'Open a password reset link',
  'GET /auth/invitations/mine': 'List my team invitations',
  // System
  'GET /internal/health': 'Check if the API is running',
  'GET /internal/readiness': 'Check the database and other services',
  'GET /internal/version': 'Get the running version',
  'POST /webhooks/payments/razorpay': 'Receive payment updates from Razorpay',
};

/** Path words that say who a route is for, not what it does. */
const AUDIENCE = new Set(['admin', 'auth', 'door', 'internal', 'public']);

/** First words that make a trailing segment an action: `/pause`, `/pause-sales`. */
const VERBS = new Set(
  (
    'accept adjust approve assign ban block cancel close complete confirm consume credit deactivate debit ' +
    'decline duplicate end escalate execute force freeze link merge offer pause post provision publish ' +
    'reauthorize reconcile redeem refresh reinstate reject release reopen reply request resend resolve ' +
    'respond restore resubmit resume retry reverse review revoke submit suspend terminate unban unbind ' +
    'unblock unfreeze unpublish update verify'
  ).split(' '),
);

/** Words that look plural, or have no singular worth using. */
const UNCOUNTABLE = new Set(
  'access analytics availability finance marketing settings social sales stats status'.split(' '),
);

/** Verbs that need a word after them: "Respond to an event change". */
const VERB_PHRASES: Readonly<Record<string, string>> = { reply: 'reply to', respond: 'respond to' };

/** Final spelling of words a URL cannot carry. */
const SPELLING: readonly (readonly [RegExp, string])[] = [
  [/\bqr\b/g, 'QR code'],
  [/\burl\b/g, 'link'],
  [/\botp\b/g, 'code'],
  [/\ba rsvp\b/g, 'an RSVP'],
  [/\brsvp\b/g, 'RSVP'],
  [/\baddon/g, 'add-on'],
  [/\bcheck in/g, 'check-in'],
];

const isParam = (segment: string | undefined) => segment?.startsWith(':') ?? false;
const words = (segment: string) => segment.replace(/[-_.]+/g, ' ');
const lastWord = (text: string) => text.split(' ').at(-1) ?? text;

function isPlural(text: string): boolean {
  const word = lastWord(text);
  return !UNCOUNTABLE.has(word) && /[^s]s$/.test(word);
}

function singular(text: string): string {
  if (!isPlural(text)) return text;
  return text.replace(/(ie)s$|s$/, (_match, ies?: string) => (ies ? 'y' : ''));
}

const withArticle = (text: string) => `${/^(?!us|uni)[aeiou]/i.test(text) ? 'an' : 'a'} ${text}`;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The words before `index`, back to the previous `:param`: `support tickets`. */
function phraseBefore(segments: string[], index: number): { text: string; start: number } {
  let end = index;
  while (end > 0 && isParam(segments[end - 1])) end -= 1;
  let start = end;
  while (start > 0 && !isParam(segments[start - 1])) start -= 1;
  const phrase = segments.slice(start, end).map(words);
  // Only the last word keeps its plural: `/payments/attempts` → payment attempts.
  return { text: [...phrase.slice(0, -1).map(singular), ...phrase.slice(-1)].join(' '), start };
}

/** ` of an event`, for whatever `/events/:eventId/` comes before `start`. */
function owner(segments: string[], start: number, link = 'of'): string {
  if (start === 0) return '';
  const { text } = phraseBefore(segments, start);
  return text === '' ? '' : ` ${link} ${withArticle(singular(text))}`;
}

export function titleFor(method: string, url: string): string {
  const exact = TITLES[`${method.toUpperCase()} ${stripApiPrefix(url)}`];
  if (exact !== undefined) return exact;

  const segments = stripApiPrefix(url).split('/').filter(Boolean);
  while (segments.length > 1 && AUDIENCE.has(segments[0] ?? '')) segments.shift();
  // Most partner routes sit under the caller's own organization; saying so in
  // every title would only add noise.
  if (
    segments[0] === 'organizations' &&
    isParam(segments[1]) &&
    segments.length > 2 &&
    !VERBS.has(segments[2] ?? '')
  ) {
    segments.splice(0, 2);
  }
  let title = describe(method.toUpperCase(), segments);
  for (const [pattern, spelling] of SPELLING) title = title.replace(pattern, spelling);
  return capitalize(title);
}

function describe(method: string, segments: string[]): string {
  const last = segments.at(-1) ?? 'api';
  const end = segments.length - 1;
  const change = { PUT: 'update', PATCH: 'update', DELETE: 'delete' }[method];

  if (isParam(last)) {
    const { text, start } = phraseBefore(segments, end);
    const [, thing, key] = /^(.*?) by (.+)$/.exec(text) ?? [];
    const target = `${withArticle(singular(thing ?? text))}${key ? ` by ${key.toUpperCase() === 'ID' ? 'ID' : key}` : ''}`;
    return `${change ?? (method === 'GET' ? 'get' : 'update')} ${target}${owner(segments, start)}`;
  }

  if (last === 'me') return `${change ?? 'get'} my ${phraseBefore(segments, end).text}`;

  if (last === 'export.csv') return `export ${phraseBefore(segments, end).text} as CSV`;

  const [verb = '', ...rest] = words(last).split(' ');
  if (method === 'POST' && VERBS.has(verb)) {
    const { text, start } = phraseBefore(segments, end);
    // `/force-complete` is one action; `/pause-sales` is an action on sales.
    if (rest.length > 0 && !VERBS.has(rest[0] ?? '')) {
      return `${verb} ${rest.join(' ')}${owner(segments, end, 'for')}`;
    }
    const action = [VERB_PHRASES[verb] ?? verb, ...rest].join(' ');
    return `${action} ${withArticle(singular(text))}${owner(segments, start)}`;
  }

  const { text, start } = phraseBefore(segments, segments.length);
  if (method === 'POST') {
    return `create ${withArticle(singular(text))}${owner(segments, start, 'for')}`;
  }
  const verbForMethod = change ?? (isPlural(text) ? 'list' : 'get');
  return `${verbForMethod} ${text}${owner(segments, start)}`;
}
