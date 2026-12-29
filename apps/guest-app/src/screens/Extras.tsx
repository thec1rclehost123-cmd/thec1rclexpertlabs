import * as React from 'react';

import { eventFor, rupees } from '@/data/event';
import { EV } from '@/data/events';
import { extraLines, extrasOf } from '@/data/extras';
import { nav } from '@/nav/nav';
import { Stub } from '@/screens/parts/Stub';
import { BottomBar, Box, CARD, Cta, Page, Round, Scroll, T, Toast, TopBar } from '@/ui';

import type { Sample } from '@/data/demo';
import type { Extra, Picked } from '@/data/extras';

export interface ExtrasProps {
  readonly ev?: Sample;
  readonly cart?: { ga: number; cp: number; vip: number };
  readonly picked?: Picked;
  readonly onPick?: (picked: Picked) => void;
  readonly back?: () => void;
  readonly next?: () => void;
}

/**
 * 64 Ticket extras: parking, cloakroom and merchandise, between the tickets and the checkout.
 * Matches the website. Look not approved yet.
 */
export function Extras({
  ev,
  cart = { ga: 2, cp: 0, vip: 0 },
  picked,
  onPick,
  back = nav.back,
  next = nav.back,
}: ExtrasProps): React.JSX.Element {
  const [own, setOwn] = React.useState<Picked>({});
  const [message, setMessage] = React.useState({ text: '', n: 0 });
  const E = eventFor(ev ?? EV.signal);
  const id = String(E.id);
  const on = picked ?? own;
  const tickets = cart.ga + cart.cp + cart.vip;
  const people = tickets + cart.cp;
  const sum =
    cart.ga * E.P[0] +
    cart.cp * E.P[1] +
    cart.vip * E.P[2] +
    extraLines(id, on).reduce((total, line) => total + line.v, 0);
  const set = (extra: Extra, count: number): void => {
    (onPick ?? setOwn)({ ...on, [extra.id]: count });
  };
  const some = Object.values(on).some((count) => count > 0);

  return (
    <Page>
      <Scroll style={{ position: 'absolute', inset: 0 }} inside={{ paddingBottom: 150 }}>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 620,
            background: E.grad,
          }}
        />
        <Box style={{ paddingHorizontal: 16 }}>
          <TopBar title="Extras" onBack={back} backLabel="Back to tickets" />
          <Box style={{ alignItems: 'center', marginTop: 22, marginBottom: 26 }}>
            <Stub
              event={E}
              name={`${String(tickets)} ${tickets === 1 ? 'ticket' : 'tickets'}`}
              sub={E.date}
              style={{ transform: 'rotate(-3deg)' }}
            />
          </Box>
          <T
            heading
            style={{
              color: '#fff',
              fontSize: 32,
              lineHeight: 35,
              fontWeight: '600',
              letterSpacing: -0.8,
            }}
          >
            Add anything else?
          </T>
          <T
            style={{
              marginTop: 10,
              marginBottom: 20,
              color: '#F0E8E5',
              fontSize: 17,
              lineHeight: 25,
            }}
          >
            These go on your order and are kept for you at the club.
          </T>
          <Box style={{ ...CARD, overflow: 'hidden' }}>
            {extrasOf(id).map((extra, i) => {
              const count = on[extra.id] ?? 0;
              const max = extra.each ? people : (extra.max ?? 1);
              const full = count >= max;
              return (
                <Box
                  key={extra.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 88,
                    paddingVertical: 12,
                    paddingLeft: 20,
                    paddingRight: 16,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: 'rgba(255,255,255,.1)',
                  }}
                >
                  <Box style={{ flex: 1 }}>
                    <T style={{ color: '#fff', fontSize: 18, lineHeight: 22.5, fontWeight: '600' }}>
                      {extra.name}
                    </T>
                    <T style={{ marginTop: 3, color: '#F0E8E5', fontSize: 15, lineHeight: 20 }}>
                      {extra.note}
                    </T>
                    <T style={{ marginTop: 4, color: '#fff', fontSize: 16, fontWeight: '600' }}>
                      {rupees(extra.price)}
                    </T>
                  </Box>
                  {count ? (
                    <>
                      <Round
                        icon="minus"
                        label={`Remove one ${extra.name}`}
                        onPress={() => {
                          set(extra, count - 1);
                        }}
                      />
                      <Box live style={{ width: 14 }}>
                        <T
                          style={{
                            color: '#fff',
                            textAlign: 'center',
                            fontSize: 20,
                            fontWeight: '600',
                          }}
                        >
                          {count}
                        </T>
                      </Box>
                    </>
                  ) : null}
                  <Round
                    icon="plus"
                    label={`Add one ${extra.name}`}
                    color="#000"
                    style={{ backgroundColor: '#fff', opacity: full ? 0.4 : 1 }}
                    onPress={() => {
                      if (!full) set(extra, count + 1);
                      else
                        setMessage({
                          text: extra.each
                            ? 'One for each person'
                            : `You can add up to ${String(max)}`,
                          n: message.n + 1,
                        });
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        </Box>
      </Scroll>
      <BottomBar>
        <Cta onPress={next} amount={rupees(sum)}>
          {some ? 'Checkout' : 'Continue without extras'}
        </Cta>
      </BottomBar>
      {message.text ? <Toast key={message.n} text={message.text} /> : null}
    </Page>
  );
}
