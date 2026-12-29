# Guest Portal handover

Updated 29 December 2026. Start here. The approved design is now on every live page, on phone and
desktop, and every page reads from your server. What is left is below, under "Waiting for the
backend" and "Decisions still open".

## See it

```bash
pnpm --filter @c1rcle/app-guest-portal dev
```

- The live site is at <http://localhost:3000>. It reads the server in `NEXT_PUBLIC_API_BASE_URL`.
- The approved design, on sample data, is at <http://localhost:3000/design>. Use it to compare. See
  [design-pages.md](design-pages.md).

## What was checked

- Types and lint have no errors. All 721 unit tests and the 13 Chromium browser tests pass. The
  production build works.
- Every page was looked at on a phone (390px) and a desktop (1440px), and most of them at 320, 800
  and 1024px too. Normal, empty, error and long-name states were included.
- One full trip was clicked through on both: home, event, choose tickets, pay, You're going, ticket,
  QR code.

**Not checked:** a real login, a real payment, a real email or a real SMS. Pages behind login were
tested with practice answers that match `@c1rcle/contracts`, and the payment window was a stand-in.
Safari was not tested. Please run the full trip on staging with a test guest and Razorpay test keys.

## Waiting for the backend

These parts of the design are left out of the live pages, or show less, because the server does not
give them yet. Nothing is faked.

| Part                           | What is needed                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Hosts list                     | A public list of hosts. Today `/hosts` can only build its lists from the events in `/public/discovery`    |
| Host page                      | Photo, bio, city, and an "events of this host" address. Today nights are picked out of the discovery feed |
| Venue cards                    | `photoUrl` in venue lists. Until then a card uses the poster of a coming event                            |
| Event cards                    | The organizer on discovery events                                                                         |
| Past nights                    | Past events of a venue or host                                                                            |
| Follow                         | Follow, unfollow and follower counts for venues, hosts and guests                                         |
| Map                            | A map picture or map key for the venue. Today there is an address and a Directions button                 |
| Artist pages                   | An artist record and address. Nothing exists yet                                                          |
| Notification settings          | Read and save each guest's choices                                                                        |
| Profile photo and bio          | Photo upload and a bio field                                                                              |
| Change phone or email          | A checked way to change them. Today guests are sent to Help                                               |
| Friends picker when sending    | A friends list. Today a pass is sent to an email address                                                  |
| Invoice                        | A GST invoice. Today there is only a receipt                                                              |
| VIP tables, guestlist requests | Nothing exists yet                                                                                        |
| Paying for a waitlist offer    | A way to pay for a paid offer on the website                                                              |
| Phone codes                    | The Firebase values (`NEXT_PUBLIC_FIREBASE_*`) for each environment                                       |
| Booking fee                    | Confirm the live fee rule. The one seen so far looked like a test rule                                    |

## Decisions still open

1. **Passwords.** The login page uses an email code or Google. "Forgot password", "New password" and
   "Change password" still exist, but nobody can log in with a password on the website. Add password
   login, or remove those pages. The owner decides.
2. **Legal text.** `/privacy` and `/terms` say they are still being written. `/refunds` is a draft. All
   three need a lawyer before launch.
3. **Next.js 16.4.3 has known security problems**, fixed in 16.4.5. It was not upgraded here because
   other apps in this repository use it too. `next build` can stop once to say so; run it again.
4. **Missing hosts and venues answer 200, not 404.** The guest sees "This page doesn't exist", but
   search engines get a success code. `src/app/loading.tsx` starts the answer before the page knows. It
   did this before the redesign. Fix it before launch if search results matter.
5. **Unknown events** show the private event page on purpose, because the server gives the same answer
   for both.

## Rules the owner decided

- Refunds: the guest asks, the team approves or refuses. No instant cancel and no promised refund. If
  approved, the ticket price comes back and the booking fee is kept. If the host cancels, everything
  comes back.
- Never show how many guests are going. Faces only.
- A wrong promo code only shows a short message.
- One orange, `#ff6b3f`, with white text. No orange borders on cards.
- Phone and desktop have their own layouts. Pages switch at 860px, and login switches at 1024px.
- Under-18s can't finish setup. The server checks this too.

## Integration rules

1. Keep initial reads in Server Components where they are today, then pass typed data into the feature views.
2. Keep Client Components limited to interaction: filtering, carousels, menus, forms, modal state, and motion.
3. Never fall back to fixtures after an API error in a production build. Render a typed empty, unavailable, or retry state instead.
4. Preserve money as integer paise and timestamps as ISO 8601 strings across the boundary. Format them only in the presentation layer.
5. Treat frontend auth checks as display logic only. The API must authorize every protected read and mutation.
6. Do not place access tokens in local storage. The existing auth package keeps the access token in memory and expects a backend-owned HTTP-only refresh credential.
7. Keep route-level `notFound()` behavior for missing public resources. Protected resources should distinguish unauthenticated, forbidden, and missing responses before rendering.
8. Preserve the current media rules: responsive poster dimensions, pre-generated WebP/AVIF for local assets, poster-first video loading, mobile video variants, and offscreen pause behavior.

## Where each page gets its data

Paths are under `/api/v2`. The browser never calls the server directly: it calls the routes in
`src/app/api`, which pass the request on.

| Page                                          | Server addresses                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `/`, `/explore`, `/hosts`                     | `/public/discovery`, `/public/venues/by-id/:id`                                             |
| `/search`                                     | `/public/search`, `/public/discovery`                                                       |
| `/event/[eventId]`                            | `/public/events/:id`, `/tiers`, `/ticket-addons`, `/social-policy`, `/saved-events`         |
| Choosing tickets and paying                   | `/checkout/quote`, `/checkout/holds`, `/payments/attempts`, `/payments/:id/verify`, `/rsvp` |
| `/confirmation/[id]`                          | `/orders/:id`, `/public/events/:id`                                                         |
| `/tickets`                                    | `/wallet/*`, `/tickets/:id/*`, `/ticket-transfers/*`, `/rsvp`, `/waitlist`                  |
| `/ticket-transfer/[transferId]`               | `/ticket-transfers/:id`, `/accept`, `/decline`                                              |
| `/event-cover-confirm/[challengeId]`          | `/wallet/event-cover-redemption-challenges/:id`                                             |
| `/venue/[venueId]`, `/host/[hostId]`          | `/public/venues/:slug`, `/public/hosts/:slug`, `/public/discovery`                          |
| `/profile` and settings                       | `/profile/me`, `/orders`, `/wallet/tickets`, `/social/*`, `/saved-events`                   |
| `/profile/[userId]`                           | `/social/profiles/:id`                                                                      |
| `/help`                                       | `/support/tickets`                                                                          |
| `/login`, `/signup`, `/onboarding` and others | `/auth/*`, `/profile/onboarding`                                                            |

The files named `*.fixture.ts` and `*.test-fixtures.ts` are used by tests only. Some type names still
end in `Fixture`; they hold real server data.

## Login

`@c1rcle/auth` holds the session. The access token stays in memory, and the refresh cookie belongs to
the server. Authorization belongs to the server: a hidden button is not a permission check.

## Cache and freshness policy

- Editorial homepage content and public directories: cached with bounded revalidation and tag-based invalidation.
- Public event pages: cached by event id/slug and invalidated when the event, venue, host, availability label, or poster changes.
- Search results: cache only stable public query combinations; paginate rather than shipping an unbounded catalogue to the browser.
- Profile, wallet, checkout, and confirmation: private/no-store unless the backend supplies a user-scoped caching design.
- Ticket availability and checkout totals: always revalidated at the authoritative mutation boundary.

## Loading and error behavior

- Add route `loading.tsx` files only where a real backend read can suspend long enough to need one. Skeleton dimensions must match final content to protect CLS.
- Public missing records use `notFound()`.
- Network/provider failures use an honest retry state and do not silently render fixtures.
- Empty search, no tickets, no events, and no public profile content remain valid product states, not errors.
- Confirmation must never be inferred from a client redirect. Render it only from an authenticated verified order response.

## Performance budgets

These are handoff gates, not suggestions:

- Mobile hero video: target at most 800 KB; desktop hero video: target at most 2 MB.
- Below-fold desktop video: target at most 2 MB and never requested before its section approaches the viewport.
- Event card image: target at most 200 KB at its delivered dimensions.
- LCP image/video poster: present in initial HTML, correctly sized, and not blocked by client JavaScript.
- Route-specific interactive JavaScript: add only for features used on that route. Avoid mounting a global query, theme, or animation provider when the route does not need it.
- No continuous animation loop when the element is offscreen, the tab is hidden, Save-Data is enabled, or reduced motion is requested.
- No layout reads in a per-frame scroll callback. Cache geometry and batch visual writes through `requestAnimationFrame`.
- No permanent `will-change`; apply it only while an interaction or scroll sequence is active.
- No unexpected layout movement from images, posters, videos, fonts, or skeletons.

## Backend-ready acceptance checklist

- Production typecheck, lint, unit tests, and build pass.
- Public dynamic routes return real 404 responses for unknown ids.
- Anonymous and authenticated ticket states are determined before meaningful paint.
- Every API response is mapped into the relevant presentation DTO at the route boundary.
- No production path imports a fixture or substitutes fixture data after an API failure.
- Checkout and confirmation have explicit pending, failure, expired, and success states.
- QR/pass UI does not expose reusable entry material without backend authorization and expiry.
- Images have explicit dimensions/sizes; local media uses generated formats; videos have posters and mobile sources.
- Motion is compositor-friendly, visibility-gated, and reduced-motion safe.
- Browser smoke tests cover home, explore, event, checkout, confirmation, tickets, profile, host, and venue at desktop and mobile widths.
- Real backend integration adds contract tests for DTO mapping plus E2E evidence for anonymous browsing, authenticated wallet, checkout, and confirmation.
