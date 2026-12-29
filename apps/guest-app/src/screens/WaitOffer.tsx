import * as React from 'react';

import { demo } from '@/data/demo';
import { darker, eventFor, rupees } from '@/data/event';
import { nav } from '@/nav/nav';
import { Stub } from '@/screens/parts/Stub';
import { Box, Cta, Img, Page, Round, Scroll, T, safeBottom } from '@/ui';

import type { Sample } from '@/data/demo';

export interface WaitOfferProps {
  readonly ev?: Sample;
  /** The offer has run out. */
  readonly gone?: boolean;
}

/**
 * 66 A waitlist ticket came free. 66A The offer has run out.
 * Matches the website. Look not approved yet.
 */
export function WaitOffer({ ev, gone }: WaitOfferProps): React.JSX.Element {
  const E = eventFor(ev);
  const head = gone ? 'This ticket has gone' : 'A ticket is free for you';
  return (
    <Page background={gone ? '#1C1C1C' : darker(E.col, 0.2)}>
      <Scroll style={{ flex: 1 }} inside={{ paddingBottom: safeBottom(34) }}>
        <Box
          quiet
          style={{ height: 380, overflow: 'hidden', backgroundColor: gone ? '#2E2E2E' : E.col }}
        >
          <Img
            src={E.img}
            style={{
              position: 'absolute',
              left: '-10%',
              top: '-10%',
              width: '120%',
              height: '120%',
              filter: `blur(16px) brightness(.62)${gone ? ' grayscale(1)' : ''}`,
            }}
          />
          <Box
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingBottom: safeBottom(34),
            }}
          >
            <Stub
              event={E}
              name="1 General"
              sub={E.date}
              spent={gone}
              style={{ transform: 'rotate(-4deg)' }}
            />
          </Box>
        </Box>
        <Box style={{ paddingTop: 24, paddingHorizontal: 20 }}>
          <Box style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
            <T
              heading
              style={{
                flex: 1,
                marginTop: 5,
                color: '#fff',
                fontSize: 30,
                lineHeight: 33.6,
                fontWeight: '600',
                letterSpacing: -0.75,
              }}
            >
              {head}
            </T>
            <Round
              icon="close"
              label="Close"
              onPress={nav.back}
              style={{ backgroundColor: 'rgba(255,255,255,.14)' }}
            />
          </Box>
          <T style={{ marginTop: 12, color: '#EBE3E0', fontSize: 17, lineHeight: 25.5 }}>
            {gone
              ? 'The offer ended, so it went to the next person in line. You haven’t paid anything.'
              : 'It’s kept for you until 9 PM today. After that it goes to the next person in line.'}
          </T>
          {gone ? null : (
            <Box
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginTop: 20,
                paddingVertical: 16,
                paddingHorizontal: 20,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,.08)',
              }}
            >
              <Box style={{ flexShrink: 1 }}>
                <T style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>1 General entry</T>
                <T style={{ marginTop: 2, color: '#EBE3E0', fontSize: 15 }}>
                  {E.name}, {E.date}
                </T>
              </Box>
              <T style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>{rupees(E.P[0])}</T>
            </Box>
          )}
          <Box style={{ marginTop: 22, gap: 8 }}>
            {gone ? (
              <Cta
                onPress={() => {
                  nav.go('Event', { ev: E.id });
                }}
              >
                See the event
              </Cta>
            ) : (
              <>
                <Cta
                  onPress={() => {
                    nav.go('Checkout', {
                      props: { ev: ev ?? null, cart: { ga: 1, cp: 0, vip: 0 } },
                    });
                  }}
                >
                  Get the ticket
                </Cta>
                <Cta
                  quiet
                  onPress={() => {
                    demo.set('left-waitlist', true);
                    nav.back();
                  }}
                >
                  Leave the waitlist
                </Cta>
              </>
            )}
          </Box>
        </Box>
      </Scroll>
    </Page>
  );
}
