# Event start and end times

Reply to the partner dashboard's "overnight and long events" request. Applies to `startAt` and
`endAt` on events. The request and response fields have not changed.

## The rules

1. An event is the whole range from `startAt` up to, but not including, its end. It may cross
   midnight.
2. `endAt` must be after `startAt`. Equal is rejected.
3. There is no maximum event length.
4. **If `endAt` is `null`, the event is taken to run for 6 hours from `startAt`.** The stored and
   returned value stays `null`.
5. An event belongs to its **start date in IST** wherever events are grouped by day.
6. Times are stored and returned unchanged. The server never rebuilds `endAt` from draft strings.
7. A new event must start in the future, and an event can't be moved to a start in the past. Sending
   back the stored start is fine, so an event that has started can still be edited.
8. An event that has ended can't be published. One that is in progress can.

The code for rules 1, 2, 4, 7 and 8 is in `packages/core/src/domain/models/event-policy.ts`. New code should
call `eventEffectiveEndAt`, `hasEventEnded` or `isEventInProgress` instead of comparing dates itself.

## Errors to show under End time

All three carry `fieldErrors.endAt: ["End time must be after the start time."]`.

| Request | Status | When |
| --- | --- | --- |
| `POST /organizations/:organizationId/events` | 422 | `endAt <= startAt` |
| `PATCH /events/:eventId` | 400 | The patch merged with the stored event gives `endAt <= startAt`, including when only `startAt` was sent |
| `POST /events/:eventId/lifecycle` (`reschedule`) | 400 | Same check as `PATCH` |

Rules 7 and 8 answer 400 and carry `fieldErrors.startAt`:

| Request | Message |
| --- | --- |
| `POST /organizations/:organizationId/events`, `PATCH /events/:eventId` | `Please choose a start date and time in the future.` |
| `POST /events/:eventId/publish` | `This event date has passed. Please choose a new date before you publish.` |

An update that sends neither time skips the check, so an old event with bad times can still be edited.

## Where the range is used

| Area | Behaviour |
| --- | --- |
| Ticket sales | Open until the event ends |
| Check-in | Opens at `entryRules.doorsOpenAt`, or `startAt`; closes 5 minutes before the end |
| Door app, `date=today` | Events starting today in IST, plus any still in progress after midnight. A named date means the start date only |
| Venue overview, "tonight" | Same as the door app |
| Public discovery | Includes events in progress. Looks back 3 days, so an event running longer than that leaves this feed but stays listed elsewhere |
| Partner event cards, partner public profile, event guest list | An event stays until it ends, not until it starts |
| Venue slots and calendar | Clashes use the full range, including the 6-hour fallback |
| Organization calendar and venue analytics | Counted on the start date in IST |
| No-show rate | Known once the event ends |
| Settlement | Hold periods count from the event's end |

## Limits that still apply

- **Venue availability slots are limited to 24 hours.** A Host event on a Venue slot must fit inside
  that slot, so it is limited too. This limit was there before; changing it needs a product decision.
- **A Venue can still create two of its own events at the same time.** Only clashes with blocks and
  pending or booked slots are rejected. Host bookings are checked against events as well.
- **Lineup times** (`media.spotlights`) are checked for `HH:mm` format only, so a set from 23:30 to
  01:00 is valid.
- No job moves events to `started` or `ended` by the clock. Use the times, not `status`, to decide
  whether an event is live.
