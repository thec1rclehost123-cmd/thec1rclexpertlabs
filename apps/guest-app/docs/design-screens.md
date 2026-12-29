# Guest app: design screens

Every screen of the guest app design, running as a real phone app (Expo, React Native) on sample
data. Use it to see, tap and test each screen while you connect the backend.

## Run it

```bash
pnpm install
pnpm --filter @c1rcle/app-guest-app dev
```

Scan the code with a phone on the same Wi-Fi that has Expo Go, or press `i` for the iPhone
simulator or `w` for a browser. `/design` lists every screen and `/design/9` opens number 9.

- Nothing calls the server. Orders, saves and logins reset when the app restarts, and no payment is
  real. Any email, password and 6 digits log you in.
- Sample codes: `KABIR` and `REDLAMP10` work, `FIRSTNIGHT` is the first night offer, `NEHA20`
  has expired.
- A production build stops with an error while `SAMPLE_DATA` in `app.config.ts` is true. The design
  list is hidden in production.

## Where things are

| Path           | What it holds                                                             |
| -------------- | ------------------------------------------------------------------------- |
| `app/`         | Addresses. Four tabs, each with its own stack                             |
| `src/screens/` | One file per screen: values at the top, layout in `render`                |
| `src/ui/`      | Shared parts: text, box, button, field, page, toast, ticket shape, icons  |
| `src/theme/`   | Fonts, pictures and movements                                             |
| `src/nav/`     | Moving between screens and what each is opened with                       |
| `src/data/`    | Sample records and the agreed rules. **This is what the server replaces** |
| `src/design/`  | The numbered list                                                         |
| `__tests__/`   | Prices, limits, refunds, codes, sign-up checks and links                  |

`src/data/demo.ts` acts as the server and holds the session. `limits.ts`, `refunds.ts`, `codes.ts`
and `account.ts` hold rules. The server must check every one of them again.

## Connecting a screen

1. Replace what the screen reads from `src/data` with the API client, and give it real types.
2. Take its file out of the relaxed list in `eslint.config.ts`. That list exists only because sample
   records have no fixed shape.
3. Compare it with its number under `/design`.
4. When nothing uses the sample data, delete it with `src/design` and `app/design`, then set
   `SAMPLE_DATA` to false.

## Agreed rules

- 10 tickets in an order at most, and one free ticket each.
- No guest counts, no usernames and no countdown on held tickets.
- Guests must be 18 or older.
- Guests ask for a refund and the team answers in Help. There is no instant cancel. If approved, the
  guest gets the ticket price back and the booking fee is kept. If the host cancels, everything is
  paid back.
- A promo code that is wrong or expired is only ever a toast, never a screen of its own. A link such
  as `event?ev=lamp&code=NEHA20` opens the event with that toast.
- One orange, `#FF6B3F`, with white text and its glow on buttons. No orange borders on cards.

## Every screen

(N) was drawn after the approved design, so its look is not approved yet. (O) is in as it is and not
final. Everything else is approved. Server support is carried over from the website's list of
28 December 2026 where the page is the same. "Check" means nobody has looked yet. The backend team
should confirm all of it.

| No. | Screen                          | File in `src/screens`     | Address                 | Server support                                              |
| --- | ------------------------------- | ------------------------- | ----------------------- | ----------------------------------------------------------- |
| 1   | Explore                         | `Explore.tsx`             | `/`                     | Ready                                                       |
| 1A  | Explore, loading                | `Explore.tsx`             | `/`                     | Ready                                                       |
| 1B  | Explore, offline                | `Explore.tsx`             | `/`                     | Ready                                                       |
| 1C  | Explore, error                  | `Explore.tsx`             | `/`                     | Ready                                                       |
| 1D  | Explore, no events in city      | `Explore.tsx`             | `/`                     | Ready                                                       |
| 2   | Event page                      | `Event.tsx`               | `/event`                | Ready. No event colour is stored                            |
| 2A  | Event page, full length         | `Event.tsx`               | `/event`                | Ready. No event colour is stored                            |
| 2B  | Event page, hosted by the venue | `Event.tsx`               | `/event`                | Ready. No event colour is stored                            |
| 3   | You're going                    | `Going.tsx`               | `/going`                | Ready                                                       |
| 4   | Your order                      | `Pass.tsx`                | `/pass`                 | Ready. Wallet passes are not connected                      |
| 4A  | Your order, full length         | `Pass.tsx`                | `/pass`                 | Ready. Wallet passes are not connected                      |
| 4B  | Your order, offline             | `Pass.tsx`                | `/pass`                 | Ready. Wallet passes are not connected                      |
| 5   | Tickets wallet                  | `Tickets.tsx`             | `/tickets`              | Ready                                                       |
| 5B  | Tickets, empty                  | `Tickets.tsx`             | `/tickets`              | Ready                                                       |
| 6   | Who's going                     | `Guests.tsx`              | `/guests`               | Check                                                       |
| 7   | User profile                    | `UserProfile.tsx`         | `/user-profile`         | Partly. No photo or bio                                     |
| 8   | Choose tickets                  | `Tiers.tsx`               | `/tiers`                | Ready                                                       |
| 8A  | Choose tickets, full length     | `Tiers.tsx`               | `/tiers`                | Ready                                                       |
| 9   | Checkout                        | `Checkout.tsx`            | `/checkout`             | Ready. Razorpay is not connected in the app                 |
| 10  | Host profile                    | `Host.tsx`                | `/host`                 | Partly. No photo or bio. Follow is not connected            |
| 11  | Venue, The Basement             | `VenueBasement.tsx`       | `/venue-basement`       | Partly. Follow is not connected                             |
| 12  | Venue, Kila Hall                | `VenueKila.tsx`           | `/venue-kila`           | Partly. Same as 11                                          |
| 13  | Venue, Glasshouse               | `VenueGlasshouse.tsx`     | `/venue-glasshouse`     | Partly. Same as 11                                          |
| 14  | Venue, Substation               | `VenueSubstation.tsx`     | `/venue-substation`     | Partly. Same as 11                                          |
| 15  | Hosts (O)                       | `Hosts.tsx`               | `/hosts`                | Partly                                                      |
| 16  | My profile (O)                  | `Profile.tsx`             | `/profile`              | Partly. No photo or bio                                     |
| 17  | Search                          | `Search.tsx`              | `/search`               | Events ready. Check venues, hosts and artists               |
| 17A | Search, no results              | `Search.tsx`              | `/search`               | Events ready. Check venues, hosts and artists               |
| 18  | Search, typing                  | `Search.tsx`              | `/search`               | Events ready. Check venues, hosts and artists               |
| 19  | Filters                         | `Filters.tsx`             | `/filters`              | Check                                                       |
| 20  | Filter results                  | `Search.tsx`              | `/search`               | Events ready. Check venues, hosts and artists               |
| 21  | Map (O)                         | `Map.tsx`                 | `/map`                  | Check that venues have a map position                       |
| 22  | Saved events                    | `Saved.tsx`               | `/saved`                | Ready                                                       |
| 22A | Saved, empty                    | `Saved.tsx`               | `/saved`                | Ready                                                       |
| 23  | Notifications                   | `Notifications.tsx`       | `/notifications`        | Check. Push messages are not connected                      |
| 23A | Notifications, empty            | `Notifications.tsx`       | `/notifications`        | Check. Push messages are not connected                      |
| 24  | Payment, sample step (N)        | `Payment.tsx`             | `/payment`              | Sample step. Razorpay's own window replaces it              |
| 25  | Payment failed                  | `PayFailed.tsx`           | `/pay-failed`           | Ready                                                       |
| 26  | Guestlist                       | `Guestlist.tsx`           | `/guestlist`            | **None yet**                                                |
| 27  | Guestlist request sent          | `GuestlistSent.tsx`       | `/guestlist-sent`       | **None yet**                                                |
| 28  | VIP tables                      | `Tables.tsx`              | `/tables`               | **None yet**                                                |
| 29  | Waitlist                        | `Waitlist.tsx`            | `/waitlist`             | Joining and leaving ready. Check the place in line          |
| 30  | Settings                        | `Settings.tsx`            | `/settings`             | Not needed                                                  |
| 31  | Privacy and safety              | `Privacy.tsx`             | `/privacy`              | Partly                                                      |
| 32  | Notification choices            | `NotificationChoices.tsx` | `/notification-choices` | **None yet**                                                |
| 33  | Blocked people                  | `Blocked.tsx`             | `/blocked`              | Check                                                       |
| 34  | Block someone                   | `Block.tsx`               | `/block`                | Check                                                       |
| 35  | Report                          | `Report.tsx`              | `/report`               | Check                                                       |
| 35A | Report an event                 | `Report.tsx`              | `/report`               | Check                                                       |
| 35B | Report a host                   | `Report.tsx`              | `/report`               | Check                                                       |
| 36  | Find friends from contacts      | `ContactSync.tsx`         | `/contact-sync`         | **None yet**                                                |
| 37  | Delete account                  | `DeleteAccount.tsx`       | `/delete-account`       | Check                                                       |
| 38  | Policies                        | `Policies.tsx`            | `/policies`             | Not needed. The wording is a draft, not approved legal text |
| 38A | Policy, open                    | `Policies.tsx`            | `/policies`             | Not needed. The wording is a draft, not approved legal text |
| 39  | Send a pass                     | `SendPass.tsx`            | `/send-pass`            | Ready. The friends picker is new                            |
| 39A | Pass sent                       | `SendPass.tsx`            | `/send-pass`            | Ready. The friends picker is new                            |
| 40  | Claim a pass                    | `ClaimPass.tsx`           | `/claim-pass`           | Ready                                                       |
| 40A | Already claimed                 | `ClaimPass.tsx`           | `/claim-pass`           | Ready                                                       |
| 40B | Taken back                      | `ClaimPass.tsx`           | `/claim-pass`           | Ready                                                       |
| 40C | Your own pass                   | `ClaimPass.tsx`           | `/claim-pass`           | Ready                                                       |
| 41  | Order and invoice               | `Invoice.tsx`             | `/invoice`              | Receipt only, no GST invoice                                |
| 42  | Ask for a refund (N)            | `RefundAsk.tsx`           | `/refund-ask`           | Ready. It is a request, nothing is paid back on the spot    |
| 42A | Too late to ask (N)             | `RefundAsk.tsx`           | `/refund-ask`           | Ready. It is a request, nothing is paid back on the spot    |
| 43  | Your refund request (N)         | `RefundStatus.tsx`        | `/refund-status`        | Match the steps to the server's refund states               |
| 43A | Refund request, answered (N)    | `RefundStatus.tsx`        | `/refund-status`        | Match the steps to the server's refund states               |
| 44  | Friends                         | `Friends.tsx`             | `/friends`              | **None yet**                                                |
| 44A | Friend requests                 | `Friends.tsx`             | `/friends`              | **None yet**                                                |
| 44B | Find friends                    | `Friends.tsx`             | `/friends`              | **None yet**                                                |
| 44C | Contacts are off                | `Friends.tsx`             | `/friends`              | **None yet**                                                |
| 45  | Edit profile                    | `EditProfile.tsx`         | `/edit-profile`         | Partly. No photo or bio                                     |
| 46  | Your scenes                     | `Scenes.tsx`              | `/scenes`               | Ready, from `interestOptions`                               |
| 47  | Following                       | `Following.tsx`           | `/following`            | Check                                                       |
| 48  | Orders and invoices             | `Orders.tsx`              | `/orders`               | Ready                                                       |
| 49  | Change phone number             | `ChangePhone.tsx`         | `/change-phone`         | Check                                                       |
| 49A | Change email                    | `ChangePhone.tsx`         | `/change-phone`         | Check                                                       |
| 50  | Sign in with                    | `SignInWith.tsx`          | `/sign-in-with`         | Check. Google and Apple login are not connected             |
| 51  | Log out                         | `LogOut.tsx`              | `/log-out`              | Ready                                                       |
| 52  | Help centre                     | `Help.tsx`                | `/help`                 | Ready                                                       |
| 52A | Help article                    | `Help.tsx`                | `/help`                 | Ready                                                       |
| 53  | Your help requests              | `Help.tsx`                | `/help`                 | Ready                                                       |
| 54  | Support chat                    | `Help.tsx`                | `/help`                 | Ready                                                       |
| 54A | Attach an order                 | `Help.tsx`                | `/help`                 | Ready                                                       |
| 55  | Opening a shared link           | `Link.tsx`                | `/link`                 | Needs app links set up                                      |
| 55A | Link, event ended               | `Link.tsx`                | `/link`                 | Needs app links set up                                      |
| 55B | Link, event taken down          | `Link.tsx`                | `/link`                 | Needs app links set up                                      |
| 55C | Link, code expired              | `Event.tsx`               | `/event`                | The server says if a code works                             |
| 55D | Link doesn’t work               | `Link.tsx`                | `/link`                 | Needs app links set up                                      |
| 56  | Update available                | `UpdateSoft.tsx`          | `/update-soft`          | Check                                                       |
| 57  | Update needed                   | `ForceUpdate.tsx`         | `/force-update`         | Check                                                       |
| 58  | Back soon                       | `Maintenance.tsx`         | `/maintenance`          | Check                                                       |
| 59  | Rate the app                    | `RatePrompt.tsx`          | `/rate-prompt`          | Uses the app stores                                         |
| 60  | Pop-up messages                 | `Toasts.tsx`              | `/toasts`               | Not needed                                                  |
| 60A | Pop-up messages, all            | `ToastList.tsx`           | `/toast-list`           | Not needed                                                  |
| 61  | Artist page                     | `Artist.tsx`              | `/artist`               | **None yet**                                                |
| 61A | Artist, Ishaan V                | `Artist.tsx`              | `/artist`               | **None yet**                                                |
| 61B | Artist, no upcoming nights      | `Artist.tsx`              | `/artist`               | **None yet**                                                |
| 62  | Log in or sign up (N)           | `Login.tsx`               | `/login`                | Ready                                                       |
| 62A | Log in, password (N)            | `Login.tsx`               | `/login`                | Ready                                                       |
| 62B | Sign up (N)                     | `Login.tsx`               | `/login`                | Ready                                                       |
| 62C | Sign up, email code (N)         | `Login.tsx`               | `/login`                | Ready                                                       |
| 62D | Forgot password (N)             | `Login.tsx`               | `/login`                | Ready                                                       |
| 62E | Reset link sent (N)             | `Login.tsx`               | `/login`                | Ready                                                       |
| 62F | New password (N)                | `Login.tsx`               | `/login`                | Ready                                                       |
| 62G | Password changed (N)            | `Login.tsx`               | `/login`                | Ready                                                       |
| 63  | Setup 1, name (N)               | `Login.tsx`               | `/login`                | Ready                                                       |
| 63A | Setup 2, birthday (N)           | `Login.tsx`               | `/login`                | Ready                                                       |
| 63B | Setup 3, phone (N)              | `Login.tsx`               | `/login`                | Ready                                                       |
| 63C | Setup 3, phone code (N)         | `Login.tsx`               | `/login`                | Ready                                                       |
| 63D | Setup 4, music (N)              | `Login.tsx`               | `/login`                | Ready                                                       |
| 63E | Verify your email (N)           | `Login.tsx`               | `/login`                | Ready                                                       |
| 63F | Verify your email, code (N)     | `Login.tsx`               | `/login`                | Ready                                                       |
| 64  | Ticket extras (N)               | `Extras.tsx`              | `/extras`               | Prices and limits come from the server quote                |
| 65  | Still checking your payment (N) | `PayCheck.tsx`            | `/pay-check`            | "Check again" must never start a new payment                |
| 66  | A ticket is free for you (N)    | `WaitOffer.tsx`           | `/wait-offer`           | Fill the end time from `offerExpiresAt`                     |
| 66A | The free ticket has gone (N)    | `WaitOffer.tsx`           | `/wait-offer`           | Fill the end time from `offerExpiresAt`                     |
| 67  | Event, postponed (N)            | `Event.tsx`               | `/event`                | Use the event status                                        |
| 67A | Event, sales paused (N)         | `Event.tsx`               | `/event`                | Use the event status                                        |
| 67B | Event, not on sale yet (N)      | `Event.tsx`               | `/event`                | Use the event status                                        |
| 67C | Event, tickets held (N)         | `Event.tsx`               | `/event`                | Use each tier's `availabilityStatus`                        |
| 68  | Order, start time changed (N)   | `Pass.tsx`                | `/pass`                 | Use `canAccept` and `canRequestRefund`                      |
| 68A | Order, night postponed (N)      | `Pass.tsx`                | `/pass`                 | As 68. A postponed pass hides its QR code                   |

## Left for you

- The Razorpay window, Google and Apple login, push messages and Wallet passes.
- App store names and IDs, signing, store builds, and app links for `thec1rcle` web addresses.
- Carrying a promoter's code from a link through to checkout. The event page only checks it today.
- The four venue screens are separate files with the same layout. Make them one when venues come from
  the server.
- Sharing to a story and to friends in the app shows a message only.

## Checked, and not checked

- Every number opens without errors in a browser at 390 wide. Main screens also at 360 and 430.
- 29 journeys pass in a browser, including buying, a failed payment, sending and claiming a pass,
  refunds, guestlist, tables, waitlist, sign-up and links.
- Looked at on an iPhone 17 Pro simulator, with the keyboard, swipes and payment tried by hand.
- It bundles for iPhone and Android. **Nobody has opened it on Android, or on a real phone.**

## Small differences from the drawings

- Lines of text can break in another place, since phones don't balance them as browsers do.
- Greyed pictures use a layer on iPhone, and blur on Android may look plainer.
- Text grows with the phone's text size up to 1.25 times.
- In Expo Go, a link that starts the app opens Explore. The same link works once the app is open.
  Test this again in a real build.

## Changed outside this folder

- Root `package.json`: 11 lines under `pnpm.overrides`. This app uses Expo 58 and the scanner
  Expo 55, and these keep the scanner on its own versions.
- `pnpm-lock.yaml`.

The scanner's type check, lint and tests, and the repository's boundary check, still pass.
