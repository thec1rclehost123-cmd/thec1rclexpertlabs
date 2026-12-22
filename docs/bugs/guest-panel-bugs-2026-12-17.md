# THE C1RCLE — Guest Panel Bug Report

Tested: 17 December 2026  •  Guest Panel (local build shared by PIyu)  •  Tested as guest, without login

**Total bugs: 11  (High: 5, Medium: 5, Low: 1)**

> **Note:** There is no working login in this build — that itself is Bug 1. Because login is dead, profile, my tickets, notifications, checkout payment, ticket transfer and refund could not be tested. No payment, booking or account was created during testing, and no existing data was changed.

## Summary

| # | Severity | Bug | Page |
|---|---|---|---|
| [1](#bug-1) | High | Login is completely dead — no email/password option, and Apple / Google / Phone Number buttons do nothing | Login page (/login) |
| [2](#bug-2) | High | Header menu button does nothing | Home page and Explore page (top-right menu icon) |
| [3](#bug-3) | High | Explore search, city filter, date filter and sort do not work | Explore page (/explore) |
| [4](#bug-4) | High | Ticket type cannot be selected on event page — booking cannot be done | Event detail page — Neon Nights (/event/neon-nights) |
| [5](#bug-5) | High | Price, venue and date do not match between event card and event page — FREE and past events also show paid tickets | Explore cards vs event detail pages |
| [6](#bug-6) | Medium | Hosts page search, HOSTS tab and area filters do not work | Hosts page (/hosts) |
| [7](#bug-7) | Medium | Preview/fixture placeholder content and wrong posters are visible to guests | Event detail pages and venue page |
| [8](#bug-8) | Medium | About, Privacy and Terms pages are empty | /about, /privacy, /terms |
| [9](#bug-9) | Medium | Headings scroll over the header logo, and the sticky "Buy tickets" bar covers page headings | Home, event detail and venue pages (on scroll) |
| [10](#bug-10) | Medium | Featured carousel next button and dots do not change the event | Explore page — featured carousel |
| [11](#bug-11) | Low | "View all guests" on event page does nothing | Event detail page — Art Collective |

---

<a id="bug-1"></a>

## Bug 1 — Login is completely dead — no email/password option, and Apple / Google / Phone Number buttons do nothing

**Severity:** High  
**Page:** Login page (/login)

![Bug 1 screenshot 1](screenshots-2026-12-17/bug-01-1.jpg)

**Steps to recreate:**

1. Open the Guest Panel home page.
2. Open the event "Neon Nights".
3. Click "GET TICKETS". The login page opens.
4. Click "CONTINUE WITH PHONE NUMBER".
5. Click "CONTINUE WITH PHONE NUMBER" again.
6. Click "CONTINUE WITH GOOGLE" two times.
7. Click "CONTINUE WITH APPLE" two times.

**Expected:** Phone Number should ask for a phone number and OTP. Google and Apple should open their sign-in page. There should also be an email/password option.

**Actual:** Nothing happens on any button. No phone field, no OTP, no Google/Apple page, no error message. Only "EXPLORE AS GUEST" works. Because of this, checkout, profile, my tickets and notifications cannot be opened at all.

**Fix:** Build login using the [agreed login and sign-up flow](#login-flow) below.

---

<a id="bug-2"></a>

## Bug 2 — Header menu button does nothing

**Severity:** High  
**Page:** Home page and Explore page (top-right menu icon)

![Bug 2 screenshot 1](screenshots-2026-12-17/bug-02-1.jpg)

**Steps to recreate:**

1. Open the home page.
2. Click the round menu icon at the top-right corner.
3. Go to the Explore page.
4. Click the same menu icon again.

**Expected:** The menu should open with navigation, login and profile options.

**Actual:** No menu opens. The page stays the same every time (clicked 3 times).

---

<a id="bug-3"></a>

## Bug 3 — Explore search, city filter, date filter and sort do not work

**Severity:** High  
**Page:** Explore page (/explore)

![Bug 3 screenshot 1](screenshots-2026-12-17/bug-03-1.jpg)

**Steps to recreate:**

1. Open the Explore page. It shows "6 EVENTS FOUND".
2. Type "Neon" in "Search events" and press Enter.
3. Clear the search and type "Jazz".
4. Clear the search and type wrong text "zzqqxxyy12345".
5. Select city "Pune".
6. Select sort "Price: low to high".
7. Select date "Today".

**Expected:** The event list and count should change as per search/filter. Wrong text should show "no events found". Price sort should show the cheapest event first. "Today" should show only today's events.

**Actual:** The list never changes. It always shows "6 EVENTS FOUND / ALL CITIES" in the same order — even for wrong search text, Pune city, price sort (₹1,499 event still first) and "Today" (old September/October events still show on 17 December).

---

<a id="bug-4"></a>

## Bug 4 — Ticket type cannot be selected on event page — booking cannot be done

**Severity:** High  
**Page:** Event detail page — Neon Nights (/event/neon-nights)

![Bug 4 screenshot 1](screenshots-2026-12-17/bug-04-1.jpg)

**Steps to recreate:**

1. Open the Explore page.
2. Open the event "Neon Nights".
3. Scroll to the ticket section "GET ON THE LIST".
4. Click "Gallery Pass — ₹800".
5. Click "Artist Circle — ₹1,200".

**Expected:** The clicked ticket type should get selected, quantity option should come, and the continue button should become active.

**Actual:** No ticket type gets selected. The button stays disabled ("SELECT A TIER TO CONTINUE") and no quantity option comes. "GET TICKETS" only goes to the broken login page (Bug 1), so booking is not possible.

---

<a id="bug-5"></a>

## Bug 5 — Price, venue and date do not match between event card and event page — FREE and past events also show paid tickets

**Severity:** High  
**Page:** Explore cards vs event detail pages

![Bug 5 screenshot 1](screenshots-2026-12-17/bug-05-1.jpg)

![Bug 5 screenshot 2](screenshots-2026-12-17/bug-05-2.jpg)

**Steps to recreate:**

1. Open the Explore page and note the card details: "Neon Nights — FROM ₹1,499, The Glass House, Mumbai, Sat 12 Sept".
2. Open "Neon Nights" and check the price on the detail page.
3. Go back and open "Art Collective", which shows "FREE" on the card.
4. Check its detail page price and venue.
5. Open "Indie Jam" (card: ₹799, Koregaon Park) and check its detail page.

**Expected:** Card and detail page should show the same price, venue and date. A FREE event should show ₹0. A past event should not be bookable.

**Actual:** Neon Nights detail says "Buy tickets from ₹800" with ₹800/₹1,200 tickets, and the date 12 September 2026 is already past (today is 17 December 2026), still it shows buy options. Art Collective card says FREE, but detail says "Buy tickets from ₹800" and venue changes from Bandra to Colaba/The Mill. Indie Jam card ₹799/Koregaon Park becomes ₹800/Kalyani Nagar. Same generic ₹800/₹1,200 tickets come on every event checked.

---

<a id="bug-6"></a>

## Bug 6 — Hosts page search, HOSTS tab and area filters do not work

**Severity:** Medium  
**Page:** Hosts page (/hosts)

![Bug 6 screenshot 1](screenshots-2026-12-17/bug-06-1.jpg)

![Bug 6 screenshot 2](screenshots-2026-12-17/bug-06-2.jpg)

**Steps to recreate:**

1. Open the Hosts page. It shows 6 venues.
2. Type wrong text "zzqqxx" in the search box.
3. Click the "HOSTS" tab.
4. Click the "Baner" area chip.

**Expected:** Wrong search should show "no results". HOSTS tab should show hosts. Area chip should filter venues of that area.

**Actual:** Nothing changes. Same 6 venues keep showing, VENUES tab stays selected, and no "no results" message comes. Area chips are Pune areas, but the venues list also has Mumbai/Bengaluru venues.

---

<a id="bug-7"></a>

## Bug 7 — Preview/fixture placeholder content and wrong posters are visible to guests

**Severity:** Medium  
**Page:** Event detail pages and venue page

![Bug 7 screenshot 1](screenshots-2026-12-17/bug-07-1.jpg)

![Bug 7 screenshot 2](screenshots-2026-12-17/bug-07-2.jpg)

**Steps to recreate:**

1. Open the event "Neon Nights".
2. Check the poster and scroll the full detail page.
3. Open "Art Collective" and scroll to the guest/room policy section.
4. Check posters of "Rooftop Jazz" and "Techno Bunker" on the home/Explore page.

**Expected:** Real event poster, real date and real content should show to guests.

**Actual:** Detail page shows "FIXTURE PREVIEW", "GUESTLIST PREVIEW", "THIS FIXTURE CONTENT IS FOR LAYOUT PREVIEW" and "STANDARD ADMISSION PREVIEW" text. Neon Nights poster says "One Direction / 23RD NOV" but the event date is 12 Sept. Rooftop Jazz poster says "FIDDLECRAFT NOV 12" and Techno Bunker poster says "MAHOTSAV". The venue page also reuses the same One Direction poster.

---

<a id="bug-8"></a>

## Bug 8 — About, Privacy and Terms pages are empty

**Severity:** Medium  
**Page:** /about, /privacy, /terms

![Bug 8 screenshot 1](screenshots-2026-12-17/bug-08-1.jpg)

![Bug 8 screenshot 2](screenshots-2026-12-17/bug-08-2.jpg)

![Bug 8 screenshot 3](screenshots-2026-12-17/bug-08-3.jpg)

**Steps to recreate:**

1. Scroll to the footer and click "ABOUT".
2. Go back and click "PRIVACY".
3. Go back and click "TERMS".

**Expected:** Each page should show its real content — about text, privacy policy and terms.

**Actual:** Each page shows only a big heading ("ABOUT THE C1RCLE" / "PRIVACY POLICY" / "TERMS OF SERVICE") and one tagline. No actual content is there.

---

<a id="bug-9"></a>

## Bug 9 — Headings scroll over the header logo, and the sticky "Buy tickets" bar covers page headings

**Severity:** Medium  
**Page:** Home, event detail and venue pages (on scroll)

![Bug 9 screenshot 1](screenshots-2026-12-17/bug-09-1.jpg)

![Bug 9 screenshot 2](screenshots-2026-12-17/bug-09-2.jpg)

**Steps to recreate:**

1. Open the home page and scroll down slowly.
2. Watch the "FEATURED DROPS" heading near the top header.
3. Open an event page and scroll to the ticket section.
4. Watch the sticky "Buy tickets from ₹800" bar and the "GET ON THE LIST" heading.

**Expected:** Headings should go under the header cleanly and should not be covered by the sticky bar.

**Actual:** Headings like "FEATURED DROPS", "WHAT IS HAPPENING NEXT" and "UPCOMING EVENTS" scroll over/under the THE C1RCLE header logo and look broken. The sticky "Buy tickets" bar covers the ticket section heading. A horizontal scrollbar is also visible at the bottom of pages.

---

<a id="bug-10"></a>

## Bug 10 — Featured carousel next button and dots do not change the event

**Severity:** Medium  
**Page:** Explore page — featured carousel

![Bug 10 screenshot 1](screenshots-2026-12-17/bug-10-1.jpg)

**Steps to recreate:**

1. Open the Explore page.
2. Note the featured event showing in the carousel.
3. Click the Next arrow of the carousel.
4. Click the dot for a different event ("Rooftop Jazz").

**Expected:** The featured event should change on Next arrow and on dot click.

**Actual:** The featured event stays "Neon Nights" after clicking the Next arrow, and stays "Neon Nights" after clicking the Rooftop Jazz dot also. The carousel never changes.

---

<a id="bug-11"></a>

## Bug 11 — "View all guests" on event page does nothing

**Severity:** Low  
**Page:** Event detail page — Art Collective

![Bug 11 screenshot 1](screenshots-2026-12-17/bug-11-1.jpg)

**Steps to recreate:**

1. Open the event "Art Collective".
2. Scroll to the guests section ("Riya and 155 others going").
3. Click "View all guests".
4. Click it again.

**Expected:** The full guest list should open.

**Actual:** Nothing opens. No guest list or popup comes, even after clicking two times. The same "Riya and 155 others going" panel stays.

---

<a id="login-flow"></a>

## Agreed login and sign-up flow (fix for Bug 1)

### Decision

- **Phone OTP is used once:** to verify the phone number at sign-up.
- **Every later login is free to run:** email + password, email OTP, or Google / Apple sign-in (OAuth).
- **Why not phone OTP for every login:** every SMS OTP costs money, so OTP-only login gets expensive as users grow. Email OTP and OAuth cost almost nothing.

| | Used for |
|---|---|
| **Phone number** | Verified once at sign-up with SMS OTP. One account per phone number. Used for account recovery and to stop duplicate or fake accounts. |
| **Email** | Main login ID (with password or email OTP). Also used for tickets, receipts and the newsletter. |
| **Google / Apple** | One-tap login and sign-up. Linked to the same account by verified email. |

### Sign-up (first time)

**With email:**
1. User taps **GET TICKETS** or **Sign up**.
2. User enters name, email and password.
3. User enters phone number → gets SMS OTP → enters it. **This is the only time SMS OTP is sent.**
4. Account is created with a verified phone. User goes back to where they were (for example, the event's ticket page).

**With Google / Apple:**
1. User taps **Continue with Google** or **Continue with Apple** and signs in there.
2. Name and email come from Google / Apple, and the email counts as verified.
3. If it's a new account: user enters phone number → SMS OTP → verified (same as step 3 above).
4. If that email already has an account: log in to that account and link Google / Apple to it.

### Login (every time after)

The user picks one of these:
- **Email + password**
- **Email OTP:** a 6-digit code sent to the email. Works for users who forgot their password or never set one (for example, OAuth sign-ups).
- **Continue with Google / Continue with Apple**

There is **no SMS OTP at login**.

### When SMS OTP is still sent

Only in these cases:
- Phone verification at sign-up.
- The user changes their phone number (verify the new one).
- Account recovery when the user has lost access to their email.

### Rules

- **OTP codes:** 6 digits, valid for 5 minutes, single use, at most 5 wrong tries.
- **Resend limits:** resend allowed after 30 seconds. Rate-limit by phone, email and IP (for example, at most 3 SMS per phone per hour) to control SMS cost and abuse.
- **Phone numbers:** stored in E.164 format (`+91XXXXXXXXXX`). A phone number can belong to only one account.
- **Passwords:** at least 8 characters, stored hashed. "Forgot password" uses email OTP.
- **Guests:** "Explore as guest" keeps working. Any action that needs an account (tickets, profile, notifications) opens this flow and returns the user to the same page after login.
- **Login page:** the buttons are **Continue with Google**, **Continue with Apple** and **Continue with email** (email opens the password and email OTP options). The current "Continue with phone number" button is removed from login and used only inside sign-up for verification.

### Options considered

- **Phone OTP as the main login, email only for newsletters** (the common pattern in many Indian apps): very user-friendly, but every login sends an SMS, so cost grows with every login. **Rejected because of cost.**
- **Chosen:** phone OTP once at sign-up, then email + password, email OTP or OAuth. This keeps a verified phone on every account while keeping login nearly free.

---

## What is working correctly

- Home, Explore, Hosts, host detail, venue detail and event detail pages open, and cards open the correct detail page.
- "EXPLORE AS GUEST" works and opens the Explore page.
- Search clear (×) button clears the typed text.
- Very long search text (300 characters) is stopped at 100 characters.
- Script-like search text is handled safely — nothing executes (but results still do not filter, Bug 3).
- Back button returns from login page to the event page.
- Footer links open their pages (but About/Privacy/Terms have no content, Bug 8).

---

## Not tested (with reason)

- Profile, My Tickets, Notifications, Settings — blocked by Bug 1 (login dead).
- Checkout price calculation, promo code, guest details form and payment — cannot reach checkout because of Bug 1 and Bug 4. No payment was done.
- Ticket transfer, refund and cancel — need login and a booked ticket.
- Sold-out event flow — no sold-out event was present in the list.
- Share and wishlist — no such button is present on the event page.
- Wrong event link / direct typed URLs — could not be checked in this local build session.
- Mobile/responsive view — could not be checked in this session.
