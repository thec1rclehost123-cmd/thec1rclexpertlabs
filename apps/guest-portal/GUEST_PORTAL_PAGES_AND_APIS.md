# Guest Portal — Pages & API Map

Source: `apps/guest-portal/src/app` (Next.js App Router). Generated from the code on branch `front_guest_panel`.

## Summary

| Item | Count |
| --- | --- |
| Page routes (`page.tsx`) | **19** (+ `sitemap.xml`) |
| — Public pages | 12 |
| — Private pages (login required) | 5 (`/profile`, `/tickets`, `/help`, `/checkout/*`, `/confirmation/*`) |
| — Redirect-only pages | 2 (`/host` → `/hosts`, `/:promoterHandle/:vanitySlug` → `/event/:slug`) |
| BFF API routes (`app/api/**/route.ts`) | **12** |
| Gateway endpoints used (`/api/v2/*`) | **18** distinct paths (9 auth, 3 support, 6 public) |

**How calls flow**

- **Browser → BFF** (`/api/auth/*`, `/api/help/*`): routes on this app's own origin. They forward to the gateway via `forwardToGateway()` (`src/lib/bff/auth-proxy.ts`, `src/lib/bff/gateway-proxy.ts`) and handle the httpOnly session cookie + CSRF.
- **Server → Gateway** (`/api/v2/public/*`, `/api/v2/auth/session`): server components call the gateway directly via `@c1rcle/api-client`.
- **Fixture**: data still comes from a local fixture file — **no real API is wired yet**.
- Private routes are guarded twice: `src/proxy.ts` (cookie check → redirect to `/login?next=…`) and `requireGuestSession()` (calls `GET /api/v2/auth/session`).
- Outside production, the public pages read events, venues and hosts through `src/lib/catalog` (`/api/v2/public/*`); sample data is never used as a fallback. Production still uses the separate SEO reads in `src/lib/seo/public-data.ts`. Fill a development database with `pnpm --filter api-gateway seed:guest-catalog` in the backend repo.

---

## 1. Pages and the APIs each one uses

| # | Page (URL) | File | Access | APIs implemented on this page | Data still from fixtures |
| --- | --- | --- | --- | --- | --- |
| 1 | `/` (Home) | `src/app/page.tsx` | Public | `GET /api/v2/public/events`; in production `/discovery` | `homeFixture` (page copy), featured drops |
| 2 | `/explore` | `src/app/explore/page.tsx` | Public | `GET /api/v2/public/events`; in production `/discovery` | — |
| 3 | `/event/[eventId]` | `src/app/event/[eventId]/page.tsx` | Public | `GET /api/v2/public/events/:slug` and `/tiers` | Guest list for sample events only |
| 4 | `/venue/[venueId]` | `src/app/venue/[venueId]/page.tsx` | Public | `GET /api/v2/public/venues/:slug`, `/events` | Page copy and gallery |
| 5 | `/host/[hostId]` | `src/app/host/[hostId]/page.tsx` | Public | `GET /api/v2/public/hosts/:slug`, `/events`, `/venues` | Page copy and gallery for sample hosts only |
| 6 | `/host` | `src/app/host/page.tsx` | Public | — (permanent redirect to `/hosts`) | — |
| 7 | `/hosts` (Directory) | `src/app/hosts/page.tsx` | Public | `GET /api/v2/public/venues`, `/hosts`, `/events` (empty in production) | — |
| 8 | `/[promoterHandle]/[vanitySlug]` (promoter link) | `src/app/[promoterHandle]/[vanitySlug]/page.tsx` | Public | `GET /api/v2/public/promoter-links/:promoterHandle/:vanitySlug` → redirects to `/event/:eventSlug?ref=:code` | — |
| 9 | `/login` | `src/app/login/page.tsx` (+ `login-page-client.tsx`) | Public | `POST /api/auth/email-otp/send`, `POST /api/auth/email-otp/sign-in`, `POST /api/auth/guest/signup/otp/send`, `POST /api/auth/guest/signup`, `POST /api/auth/google` (→ `/api/auth/google/callback`), `POST /api/auth/apple` (→ `/api/auth/apple/callback`) | — |
| 10 | `/app` (App promo) | `src/app/app/page.tsx` | Public | **None** | Home feature components (static) |
| 11 | `/about` | `src/app/about/page.tsx` | Public | **None** (static content) | — |
| 12 | `/privacy` | `src/app/privacy/page.tsx` | Public | **None** (static content) | — |
| 13 | `/terms` | `src/app/terms/page.tsx` | Public | **None** (static content) | — |
| 14 | `/profile/[userId]` (public profile) | `src/app/profile/[userId]/page.tsx` | Public | **None** | `public-profile.fixture` (profile) |
| 15 | `/profile` | `src/app/profile/page.tsx` | Private | `GET /api/v2/auth/session` (session guard), `GET /api/v2/profile/details`, wallet APIs as `/tickets`; save: `PATCH /api/profile` → `PATCH /api/v2/profile/details` | Photo upload |
| 16 | `/tickets` | `src/app/tickets/page.tsx` (+ `tickets-client.tsx`) | Private | `GET /api/v2/auth/session` (session guard), client `useSession()`, `GET /api/v2/wallet/booking-tickets`, `/wallet/tickets`, `/tickets/:id/management` | Pass QR (placeholder) |
| 17 | `/help` | `src/app/help/page.tsx` (+ `help-client.tsx`) | Private | `GET /api/v2/auth/session` (guard), `GET /api/help/tickets`, `GET /api/help/tickets/:ticketId`, `POST /api/help/tickets`, `POST /api/help/tickets/:ticketId/messages` | — (fully API-backed) |
| 18 | `/checkout/[id]` | `src/app/checkout/[id]/page.tsx` | Private | `GET /api/v2/auth/session` (session guard) | `booking.fixture`, `event-catalog.fixture` — **no order/payment API yet** |
| 19 | `/confirmation/[id]` | `src/app/confirmation/[id]/page.tsx` | Private | `GET /api/v2/auth/session` (session guard) | `booking.fixture` — **no booking lookup API yet** |
| — | `/sitemap.xml` (`sitemap.ts`, not a page) | `src/app/sitemap.ts` | Public | `GET /api/v2/public/discovery` (production only) | Venue/host lists return `[]` (no list API) |

> `PromoterClickTracker` (`POST /api/v2/public/promoter-links/click`) exists in `features/event-detail/components` but is **not rendered by any page** yet.

---

## 2. BFF API routes (this app's own `/api/*`)

| # | Method | BFF endpoint | Forwards to gateway | Used by page |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/auth/login` | `POST /api/v2/auth/login` | `/login` |
| 2 | POST | `/api/auth/signup` | `POST /api/v2/auth/signup` | `/login` |
| 3 | POST | `/api/auth/otp/send` | `POST /api/v2/auth/otp/send` | `/login` |
| 4 | POST | `/api/auth/otp/verify` | `POST /api/v2/auth/otp/verify` | `/login` |
| 5 | GET | `/api/auth/google` | `GET /api/v2/auth/google` | `/login` |
| 6 | GET | `/api/auth/google/callback` | `GET /api/v2/auth/callback/google` | Google OAuth redirect |
| — | POST | `/api/auth/guest/signup/otp/send` | `POST /api/v2/auth/guest/signup/otp/send` | `/login` (registration) |
| — | POST | `/api/auth/guest/signup` | `POST /api/v2/auth/guest/signup` | `/login` (registration) |
| — | POST | `/api/auth/apple` | `POST /api/v2/auth/apple` | `/login` |
| — | GET, POST | `/api/auth/apple/callback` | `GET` / `POST /api/v2/auth/callback/apple` | Apple OAuth redirect (`form_post` → GET) |
| 7 | GET | `/api/auth/session` | `GET /api/v2/auth/session` | `@c1rcle/auth` client (`useSession`) |
| 8 | POST | `/api/auth/refresh` | `POST /api/v2/auth/refresh` | `@c1rcle/auth` client (token refresh) |
| 9 | POST | `/api/auth/logout` | `POST /api/v2/auth/logout` | `@c1rcle/auth` client — not wired to the profile sign-out button |
| 10 | GET / POST | `/api/help/tickets` | `GET /api/v2/support/tickets` / `POST /api/v2/support/tickets` | `/help` |
| 11 | GET | `/api/help/tickets/:ticketId` | `GET /api/v2/support/tickets/:ticketId` | `/help` |
| 12 | POST | `/api/help/tickets/:ticketId/messages` | `POST /api/v2/support/tickets/:ticketId/messages` | `/help` |

---

## 3. Gateway endpoints called directly from the server/browser

| # | Method | Gateway endpoint | Caller | Used by page |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/v2/auth/session` | `requireGuestSession()` → `@c1rcle/auth/server-session` | `/profile`, `/tickets`, `/help`, `/checkout/[id]`, `/confirmation/[id]` |
| 2 | GET | `/api/v2/public/discovery` | `getPublicEventsForSitemap()` | `/`, `/explore`, `sitemap.xml` |
| 3 | GET | `/api/v2/public/events/:slug` | `getPublicEventForSeo()` | `/event/[eventId]` |
| 4 | GET | `/api/v2/public/venues/:slug` | `getPublicVenueForSeo()` | `/venue/[venueId]` |
| 5 | GET | `/api/v2/public/hosts/:slug` | `getPublicHostForSeo()` | `/host/[hostId]` |
| 6 | GET | `/api/v2/public/promoter-links/:handle/:slug` | Promoter vanity page | `/[promoterHandle]/[vanitySlug]` |
| 7 | POST | `/api/v2/public/promoter-links/click` | `PromoterClickTracker` | (not mounted yet) |

---

## 4. API integration status per page

| Status | Pages |
| --- | --- |
| ✅ Fully API-backed | `/login`, `/help`, `/[promoterHandle]/[vanitySlug]` |
| 🟢 API (sample content seeded in the dev database) | `/`, `/explore`, `/event/[eventId]`, `/venue/[venueId]`, `/host/[hostId]`, `/hosts` |
| 🟢 API, signed-in guest | `/profile`, `/tickets` |
| 🟡 Event and tickets from API; payment and confirmation are samples | `/checkout/[id]`, `/confirmation/[id]` |
| 🔴 Fixture only (public) | `/profile/[userId]` |
| ⚪ Static / no API needed | `/about`, `/privacy`, `/terms`, `/app`, `/host` (redirect) |

### APIs still missing (needed to remove fixtures)

| Page | Missing API (suggested) |
| --- | --- |
| `/profile` | Get/update current guest profile, my events, settings |
| `/tickets` | List my tickets / orders |
| `/checkout/[id]` | Get checkout event + ticket tiers, create order / payment intent, apply promoter code |
| `/confirmation/[id]` | Get booking/order by id |
| `/hosts` | Production still shows an empty directory; sitemap also returns `[]` today |
| `/profile/[userId]` | Public guest profile by id |
| `/event/[eventId]` | Mount `PromoterClickTracker` for `?ref=` clicks |
| Profile sign-out | Call `POST /api/auth/logout` instead of only clearing local state |
