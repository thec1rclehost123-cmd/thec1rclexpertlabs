/** True once the event's end time has passed — it must no longer be bookable. */
export function hasEventEnded(event: { endsAt: string }, now: number = Date.now()): boolean {
  return Date.parse(event.endsAt) <= now;
}
