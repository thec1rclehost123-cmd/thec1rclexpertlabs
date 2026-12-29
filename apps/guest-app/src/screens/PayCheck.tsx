import * as React from 'react';

import { eventFor } from '@/data/event';
import { nav } from '@/nav/nav';
import { Stub } from '@/screens/parts/Stub';
import { BottomBar, Box, CARD, Cta, Icon, Page, Scroll, T, Tap, TopBar } from '@/ui';

import type { Sample } from '@/data/demo';

export interface PayCheckProps {
  readonly ev?: Sample;
  readonly what?: string;
  /** The payment went through after all. */
  readonly found?: () => void;
}

const TEXT = { color: '#F0E8E5', fontSize: 17, lineHeight: 25, textAlign: 'center' } as const;

/**
 * 65 Still checking your payment: the bank has not said yes or no yet.
 * Matches the website. Look not approved yet.
 */
export function PayCheck({ ev, what = '2 General', found }: PayCheckProps): React.JSX.Element {
  const [busy, setBusy] = React.useState(false);
  const [tries, setTries] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );
  const E = eventFor(ev);
  const tickets = (): void => {
    nav.go('Tickets');
  };
  const again = (): void => {
    if (busy) return;
    setBusy(true);
    // In the sample, the first check has no answer and the second finds the payment.
    timer.current = setTimeout(() => {
      setBusy(false);
      if (tries) (found ?? tickets)();
      else setTries(1);
    }, 1400);
  };
  const small = (label: string, onPress: () => void, expanded?: boolean): React.JSX.Element => (
    <Tap
      onPress={onPress}
      expanded={expanded}
      style={{
        minHeight: 52,
        paddingHorizontal: 20,
        borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,.14)',
        justifyContent: 'center',
        flexShrink: 1,
      }}
    >
      <T style={{ color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' }}>{label}</T>
    </Tap>
  );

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
            height: 700,
            background: E.grad,
          }}
        />
        <Box style={{ paddingHorizontal: 16 }}>
          <TopBar title="Payment" />
          <Box style={{ width: 232, height: 305, marginTop: 36, alignSelf: 'center' }}>
            <Stub
              event={E}
              name={what}
              sub={E.date}
              style={{ transformOrigin: '0 0', transform: 'scale(1.4) rotate(-3deg)' }}
            />
            <Box
              quiet
              style={{
                position: 'absolute',
                right: -18,
                top: -18,
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: '#fff',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="clock" size={28} color="#000" />
            </Box>
          </Box>
          <T
            heading
            style={{
              marginTop: 40,
              color: '#fff',
              fontSize: 32,
              lineHeight: 34,
              fontWeight: '600',
              letterSpacing: -0.7,
              textAlign: 'center',
            }}
          >
            Still checking your payment
          </T>
          <T style={{ ...TEXT, marginTop: 14 }}>
            Your bank hasn’t confirmed it yet. Please don’t pay again. If it went through, your
            ticket will be in Tickets.
          </T>
          <Box live style={{ marginTop: 12, minHeight: 24 }}>
            <T style={{ ...TEXT, color: '#fff', fontSize: 16, fontWeight: '600' }}>
              {busy
                ? 'Checking with your bank…'
                : tries
                  ? 'No answer yet. Try again in a minute.'
                  : ''}
            </T>
          </Box>
          <Box style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 }}>
            {small('Go to Tickets', tickets)}
            {small(
              'What if it failed?',
              () => {
                setOpen(!open);
              },
              open,
            )}
          </Box>
          {open ? (
            <Box
              style={{
                ...CARD,
                marginTop: 16,
                paddingVertical: 16,
                paddingHorizontal: 20,
                animation: 'rise .25s ease-out',
              }}
            >
              <T style={{ color: '#F0E8E5', fontSize: 16, lineHeight: 24 }}>
                Then nothing is booked, and your bank sends back any money that left your account.
                You can book again after that.
              </T>
            </Box>
          ) : null}
        </Box>
      </Scroll>
      <BottomBar>
        <Cta onPress={again} dim={busy}>
          {busy ? 'Checking' : 'Check again'}
        </Cta>
      </BottomBar>
    </Page>
  );
}
