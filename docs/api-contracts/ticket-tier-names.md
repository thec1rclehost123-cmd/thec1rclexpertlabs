# Unique ticket tier names

Reply to the "block duplicate tier names within an event" request. This confirms the final status
codes and error format.

## The rule

A tier name is unique within its event. Names are compared after trimming, turning repeated spaces
into one, and ignoring case, so `General Entry`, `general entry` and ` General  Entry ` are the same.
Price, quantity, audience and status make no difference: paused and sold-out tiers still count. Other
events can use the same name. Names are stored as sent.

## Responses

| Request | Status | `code` | `fieldErrors` key |
| --- | --- | --- | --- |
| `POST /api/v2/events/:eventId/ticket-tiers` | 409 | `conflict` | `name` |
| `POST /api/v2/venues/:venueId/slot-requests` | 422 | `validation` | `eventDraft.tiers.<index>.command.name` |
| `POST /api/v2/venues/slot-requests/:slotRequestId/accept` | 409 | `conflict` | none |

The field message is always `Ticket tier name must be unique.`

Tier create:

```json
{
  "status": 409,
  "code": "conflict",
  "message": "A ticket tier named 'General Entry' already exists for this event.",
  "requestId": "…",
  "fieldErrors": { "name": ["Ticket tier name must be unique."] }
}
```

- **Slot request key.** The key is the full path in the request body, as for every other validation
  error, so it starts with `eventDraft.`. `<index>` is the repeated tier, not the first one. Three tiers
  with one name give two errors.
- **Accept.** Only a request sent before this rule can fail here. It stays pending, and the message
  tells the Venue to ask the Host for a new request. The Host has to cancel and send it again.
- **Other 409s.** Tier create also returns 409 for `Idempotency-Key` problems. Those have no
  `fieldErrors`, so check for `fieldErrors.name` before showing the message on the name field.

## Idempotency-Key

- Retrying a successful create with the same key and body returns the original 201 and tier.
- After a duplicate-name error, send the corrected name with **the same key or a new one**. Nothing was
  saved, so the refused request does not use up its key.
- Once a create succeeds, its key belongs to that exact request. Reusing it with other details returns
  a 409 without `fieldErrors`.

## Existing duplicates

They are not changed, and those events keep working, including adding tiers with other names. To list
them (read-only, with the number of orders on each tier):

```
pnpm --filter api-gateway report:duplicate-tiers
```

## Renaming

`PATCH /events/:eventId/ticket-tiers/:tierId` can't change a name. If that is added, call
`assertTierNameAvailable` (`packages/core/src/domain/models/event-catalog.ts`) inside the transaction in
`updateTier`.
