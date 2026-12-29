import * as React from 'react';

import { eventFor } from '@/data/event';
import { nav } from '@/nav/nav';
import { Box, CARD, Cta, Icon, Page, Scroll, T, TopBar, safeBottom } from '@/ui';

import type { Sample } from '@/data/demo';

export interface PaymentProps {
  readonly ev?: Sample;
  readonly total?: string;
  /** "card" or "upi", as picked at checkout. */
  readonly start?: string;
  readonly back?: () => void;
  readonly paid?: (via: string) => void;
  readonly fail?: () => void;
  readonly wait?: () => void;
}

/**
 * 24 Payment details. SAMPLE STEP: the Razorpay window opens here.
 * The approved picture draws card fields. They are left out on purpose, because the app must never
 * hold card numbers. Razorpay's own window asks for them.
 */
export function Payment({
  ev,
  total = '₹1,904',
  start = 'card',
  back = nav.back,
  paid,
  fail,
  wait,
}: PaymentProps): React.JSX.Element {
  const E = eventFor(ev);
  const upi = start === 'upi';
  return (
    <Page>
      <Scroll
        style={{ position: 'absolute', inset: 0 }}
        inside={{ paddingHorizontal: 16, paddingBottom: safeBottom(48) }}
      >
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: -16,
            left: -16,
            height: 520,
            background: E.grad,
          }}
        />
        <TopBar title={upi ? 'Pay with UPI' : 'Card or bank'} onBack={back} />
        <Box
          style={{
            ...CARD,
            alignItems: 'center',
            marginTop: 40,
            paddingVertical: 34,
            paddingHorizontal: 24,
            backgroundColor: 'rgba(0,0,0,.42)',
          }}
        >
          <Icon name="card" size={40} />
          <T
            heading
            style={{
              marginTop: 18,
              color: '#fff',
              fontSize: 26,
              lineHeight: 30,
              fontWeight: '600',
              letterSpacing: -0.5,
              textAlign: 'center',
            }}
          >
            Razorpay opens here
          </T>
          <T
            style={{
              marginTop: 10,
              color: '#F0E8E5',
              fontSize: 16,
              lineHeight: 24,
              textAlign: 'center',
            }}
          >
            {upi
              ? 'Its own window asks for the UPI ID. '
              : 'Its own window asks for the card or bank. '}
            This sample takes no payment. Pick what the bank says.
          </T>
        </Box>
        <Box style={{ marginTop: 24, gap: 10 }}>
          <Cta
            amount={total}
            onPress={() => {
              if (paid) paid(upi ? 'your UPI app' : 'your bank');
              else nav.go('Going');
            }}
          >
            Payment works
          </Cta>
          <Cta
            quiet
            onPress={
              fail ??
              (() => {
                nav.go('PayFailed');
              })
            }
          >
            Payment fails
          </Cta>
          <Cta
            quiet
            onPress={
              wait ??
              (() => {
                nav.go('PayCheck');
              })
            }
          >
            No answer from the bank
          </Cta>
        </Box>
      </Scroll>
    </Page>
  );
}
