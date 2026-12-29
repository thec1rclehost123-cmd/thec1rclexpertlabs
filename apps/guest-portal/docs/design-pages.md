# Design pages

Every page of the approved guest portal design runs inside this app, on sample data, at
`/design`. The live pages now have this design too. Use `/design` to compare them. What is still
missing on the live pages is in [frontend-backend-handoff.md](frontend-backend-handoff.md).

```bash
pnpm --filter @c1rcle/app-guest-portal dev
```

Then open <http://localhost:3000/design>. The list links to every page and state.

## What it is

- The look, wording, sizes and motion here are approved, apart from the screens listed under
  "Screens added on 28 December 2026". Please keep them.
- Nothing under `/design` calls the server. Orders, saves and logins reset on reload, and no
  payment is real. Any email, password and 6 digits log you in.
- `/design` shows "Page not found" when the environment is production.
- Every live page now has this design. The event, checkout, tickets, profile, login, help and all other
  live screens were rebuilt from it.

## Where things are

| Path                       | What it holds                                                      |
| -------------------------- | ------------------------------------------------------------------ |
| `src/app/design/`          | The one Next.js route that serves them                             |
| `src/design/routes.ts`     | Every address, and the list on `/design`                           |
| `src/design/DesignApp.tsx` | Keeps the address bar and Back button in step                      |
| `src/design/Main.jsx`      | Switches pages and holds the sample login, saves and orders        |
| `src/design/pages/`        | One file per page                                                  |
| `src/design/components/`   | Parts: header, footer, tiers, checkout, ticket and so on           |
| `src/design/data/`         | Sample events, places and orders. This is what the server replaces |
| `src/design/styles/`       | Styles, one file per page or part                                  |
| `public/design-assets/`    | Sample pictures                                                    |

Below 860px wide is the phone layout. In the styles, `.m` is phone only and `.d` is website only.

## Changing a live page

Live screens are TypeScript with CSS modules in `src/features` and `src/app`. Don't import `src/design`
from a live page: it is plain JavaScript on sample data. Compare with the same page under `/design`, on
phone and desktop.

## Removing the design pages

When you no longer need them:

1. Delete `src/design`, `src/app/design`, `public/design-assets` and
   `src/components/layout/SiteChrome.tsx`.
2. In `src/components/app-shell.tsx`, take off the two `SiteChrome` wrappers and keep what is inside.
3. Remove the `src/design` ignore lines from `eslint.config.ts`.

## Page by page

Server support was checked on 28 December 2026 and should be confirmed by the backend team.

| Design                    | File in `src/design`                                  | Connected page                                             | Server support                                              |
| ------------------------- | ----------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| Home                      | `pages/Home.jsx`                                      | `/`                                                        | Ready                                                       |
| Explore                   | `pages/Explore.jsx`                                   | `/explore`                                                 | Ready                                                       |
| Search                    | `pages/Search.jsx`                                    | `/search`                                                  | Events ready. Check venues, hosts and artists               |
| Hosts, venue, host        | `pages/Hosts.jsx`, `pages/Place.jsx`                  | `/hosts`, `/venue/[venueId]`, `/host/[hostId]`             | Partly. Hosts have no photo or bio. Follow is not connected |
| Artist                    | `pages/Place.jsx`                                     | None                                                       | **None yet**                                                |
| Event                     | `pages/Event.jsx`                                     | `/event/[eventId]`                                         | Ready. No event colour is stored                            |
| Choose tickets            | `components/Tiers.jsx`                                | `/event/[eventId]`                                         | Ready                                                       |
| Checkout, payment failed  | `components/Checkout.jsx`, `components/PayFailed.jsx` | `/checkout/[id]`                                           | Ready. Razorpay's own window replaces the drawn card fields |
| You're going              | `components/Going.jsx`                                | `/confirmation/[id]`                                       | Ready                                                       |
| Waitlist                  | `components/Waitlist.jsx`                             | `/event/[eventId]`                                         | Joining and leaving ready. Check the place in line          |
| Ask for a guestlist spot  | `components/Guestlist.jsx`                            | None                                                       | **None yet**                                                |
| VIP tables                | `components/Tables.jsx`                               | None                                                       | **None yet**                                                |
| Tickets, QR, send         | `pages/Tickets.jsx`                                   | `/tickets`                                                 | Ready. The friends picker is new                            |
| Claim a ticket            | `pages/Claim.jsx`                                     | `/ticket-transfer/[transferId]`                            | Ready                                                       |
| Refund approved           | `components/OrderDesk.jsx`                            | `/tickets`                                                 | Match the steps to the server's refund states               |
| Invoice                   | `components/OrderDesk.jsx`                            | None                                                       | Receipt only, no GST invoice                                |
| Log in, sign up, password | `pages/Login.jsx`                                     | `/login`, `/signup`, `/forgot-password`, `/reset-password` | Ready                                                       |
| Profile                   | `pages/Profile.jsx`                                   | `/profile`                                                 | Partly. No photo or bio                                     |
| Saved                     | `pages/Saved.jsx`                                     | `/profile/saved`                                           | Ready                                                       |
| Settings                  | `pages/Settings.jsx`                                  | `/profile`                                                 | Privacy partly. **Notifications: none yet**                 |
| Help                      | `pages/Help.jsx`                                      | `/help`                                                    | Ready                                                       |
| The app, About            | `pages/AppPage.jsx`, `pages/About.jsx`                | `/app`, `/about`                                           | Not needed                                                  |
| Privacy, terms, refunds   | `pages/Legal.jsx`                                     | `/privacy`, `/terms`, `/refunds`                           | Not needed. The wording is a draft, not approved legal text |
| Not found, offline, error | `pages/Oops.jsx`                                      | Error pages, offline notice                                | Not needed                                                  |
| Picture for shared links  | `components/LinkPreview.jsx`                          | `/event/[eventId]`                                         | New                                                         |

## Screens added on 28 December 2026

These were drawn after the approved design, to match it. The owner has not signed off their look
yet, so expect small changes.

| Design                               | File in `src/design`                            | Connected page or part      | To know                                                                                                     |
| ------------------------------------ | ----------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Postponed, paused, not on sale, held | `pages/Event.jsx` (`calm`)                      | `/event/[eventId]`          | Use the event status and each tier's `availabilityStatus`                                                   |
| Ticket extras                        | `components/Extras.jsx`, `data/extras.js`       | `/checkout/[id]`            | Parking, cloakroom, merchandise. Prices, limits and any fee on extras come from the server quote            |
| Still checking your payment          | `components/PayCheck.jsx`                       | `/checkout/[id]`            | Show it while the payment has no final answer. "Check again" must never start a new payment                 |
| Waitlist ticket is free, ended       | `components/WaitOffer.jsx`, `pages/Tickets.jsx` | `/tickets` (`WaitlistPane`) | Fill the end time from `offerExpiresAt`                                                                     |
| Start time changed, postponed        | `pages/Tickets.jsx` (`news`)                    | `/tickets` (`NoticeCard`)   | A postponed pass hides its QR code. Show the two buttons only when `canAccept` and `canRequestRefund` allow |
| Ask for a refund                     | `components/RefundAsk.jsx`                      | `/tickets` (`RefundDesk`)   | A request for one ticket. It does not refund or cancel anything                                             |
| First-time setup                     | `pages/Login.jsx` (`su-` steps)                 | `/onboarding`               | Google guests skip the phone step. The interests come from `interestOptions`                                |
| Verify email                         | `pages/Login.jsx` (`verify` steps)              | `/verify-email`             | Hide "Skip for now" on the way to checkout                                                                  |

## Refunds, decided on 28 December 2026

Guests ask for a refund and the team approves or refuses it. There is no instant cancel, so that
screen has been taken out. If approved, the guest gets the ticket price back and the booking fee is
kept. If the host cancels, the guest gets everything back.
