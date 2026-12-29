import * as React from 'react';

import { eventFor } from '@/data/event';
import { nav } from '@/nav/nav';
import { Box, Cta, Icon, Page, Scroll, T, TopBar, safeBottom } from '@/ui';

import type { Sample } from '@/data/demo';

export interface RefundStatusProps {
  readonly order?: Sample;
  /** Which pass it is about. */
  readonly pass?: number;
  /** The team has answered in Help. */
  readonly answered?: boolean;
  /** For an old refund that was paid: "Paid back on 9 Dec". */
  readonly paid?: { readonly amount: string; readonly on: string };
  readonly done?: () => void;
}

/**
 * 43 Your refund request, being checked. 43A Answered.
 * Changed from the approved picture and matches the website. Look not approved yet.
 */
export function RefundStatus({
  order,
  pass = 1,
  answered,
  paid,
  done = nav.back,
}: RefundStatusProps): React.JSX.Element {
  const E = eventFor(order?.ev);
  const many = ((order?.passes as string[] | undefined)?.length ?? 2) > 1;
  const steps: [string, string][] = [
    ['You asked for a refund', many ? `For pass ${String(pass)}` : 'For your pass'],
    ['Our team is checking it', answered || paid ? 'Done' : 'You keep your pass for now'],
    paid
      ? [`${paid.amount} paid back`, paid.on]
      : ['We reply in Help', answered ? 'Your answer is there now' : 'You’ll see the answer there'],
  ];
  const at = answered || paid ? 3 : 1;
  return (
    <Page background={E.deep}>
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
            height: 900,
            background: E.grad,
          }}
        />
        <TopBar title="Your refund request" onBack={done} backLabel="Back to your order" />
        <T style={{ marginTop: 26, color: '#fff', fontSize: 19, lineHeight: 27.5 }}>
          {paid
            ? 'Your refund is approved and the money is on its way back to how you paid.'
            : answered
              ? 'We’ve looked at your request. Open Help to read the answer.'
              : 'We have your request. No money has been sent back yet.'}
        </T>
        <Box label="Refund steps" role="list" style={{ marginTop: 30 }}>
          {steps.map(([name, note], i) => (
            <Box
              key={name}
              role="listitem"
              style={{ flexDirection: 'row', gap: 18, paddingBottom: i === 2 ? 0 : 24 }}
            >
              {i < 2 ? (
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: 26,
                    bottom: 0,
                    width: 2,
                    backgroundColor: i < at - 1 ? '#FF6B3F' : 'rgba(255,255,255,.3)',
                  }}
                />
              ) : null}
              <Box
                quiet
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: i < at ? '#FF6B3F' : 'transparent',
                  borderWidth: i < at ? 0 : i === at ? 3 : 2,
                  borderColor: i === at ? '#FF6B3F' : 'rgba(255,255,255,.55)',
                }}
              >
                {i < at ? <Icon name="check" size={15} weight={3} /> : null}
              </Box>
              <Box style={{ flex: 1 }}>
                <T style={{ color: '#fff', fontSize: 18, lineHeight: 26, fontWeight: '600' }}>
                  {name}
                </T>
                <T style={{ marginTop: 2, color: '#EDE4E1', fontSize: 16 }}>{note}</T>
              </Box>
            </Box>
          ))}
        </Box>
        <Cta
          style={{ marginTop: 32 }}
          onPress={() => {
            nav.go('Help');
          }}
        >
          Open Help
        </Cta>
      </Scroll>
    </Page>
  );
}
