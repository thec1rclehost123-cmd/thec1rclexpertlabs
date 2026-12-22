'use client';

import { useState } from 'react';

import { ThemedSelect } from '@/components/partner-v3/ThemedSelect';

import { CopyLinkButton } from './PromoterShareActions';

import type { PromoterEventLinkRow } from './PromoterLinksTable';
import type { PromoterEvent } from '@/lib/partner/contracts';

const channels = ['Instagram', 'WhatsApp', 'Bio', 'Direct'] as const;
const channelOptions = channels.map((item) => ({ value: item, label: item }));

export function PromoterLinkBuilder({
  events,
  links,
}: {
  readonly events: readonly PromoterEvent[];
  readonly links: readonly PromoterEventLinkRow[];
}) {
  const [eventId, setEventId] = useState(events[0]?.id ?? '');
  const [channel, setChannel] = useState<(typeof channels)[number]>('Instagram');
  const [label, setLabel] = useState('');
  const [selected, setSelected] = useState<PromoterEventLinkRow | null>(null);
  const selectedLink = links.find((link) => link.eventId === eventId) ?? null;

  return (
    <section className="promoter-link-builder pd-surface" aria-labelledby="get-link-title">
      <header>
        <div>
          <h2 id="get-link-title">Get link</h2>
        </div>
      </header>
      <div className="promoter-link-form">
        <label>
          <span>Event</span>
          <ThemedSelect
            value={eventId}
            onChange={(next) => {
              setEventId(next);
              setSelected(null);
            }}
            options={events.map((event) => ({ value: event.id, label: event.name }))}
            className=""
          />
        </label>
        <label>
          <span>Source</span>
          <ThemedSelect
            value={channel}
            onChange={(next) => {
              setChannel(next);
            }}
            options={channelOptions}
            className=""
          />
        </label>
        <label>
          <span>
            Campaign label <small>Optional</small>
          </span>
          <input
            value={label}
            onChange={(event) => {
              setLabel(event.target.value);
            }}
            maxLength={40}
            placeholder="e.g. August story"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setSelected(selectedLink);
          }}
          disabled={!selectedLink}
          title={
            !selectedLink ? 'No permanent tracked link is available for this event.' : undefined
          }
        >
          Get link
        </button>
      </div>
      {selected ? (
        <div className="promoter-link-result" aria-live="polite">
          <div>
            <span>{selected.eventName}</span>
            <strong>Permanent tracked link</strong>
            <code>{selected.shortUrl}</code>
            <small>
              {channel}
              {label.trim() ? ` · ${label.trim()}` : ''} · one link for this event
            </small>
          </div>
          <div className="promoter-link-result-actions">
            <CopyLinkButton value={`https://${selected.shortUrl}`} label="Copy" />
            <a href={`https://${selected.shortUrl}`} target="_blank" rel="noreferrer">
              View
            </a>
          </div>
        </div>
      ) : null}
    </section>
  );
}
