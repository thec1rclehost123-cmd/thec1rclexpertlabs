import * as React from 'react';

import { eventFor, rupees } from '@/data/event';
import { askable, passValues } from '@/data/refunds';
import { nav } from '@/nav/nav';
import { Box, Cta, Field, Page, Scroll, T, Tap, TopBar, safeBottom } from '@/ui';

import type { Sample } from '@/data/demo';

export interface RefundAskProps {
  readonly order?: Sample;
  /** Passes sent to friends, and passes already refunded, by number. */
  readonly sent?: Record<number, string>;
  readonly off?: Record<number, string>;
  readonly refundable?: boolean;
  /** The night has moved, so the usual deadline does not count. */
  readonly postponed?: boolean;
  readonly back?: () => void;
  readonly toSend?: () => void;
  readonly done?: (pass: number) => void;
}

const DARK = { borderRadius: 24, backgroundColor: 'rgba(0,0,0,.36)', overflow: 'hidden' } as const;
const SAMPLE = {
  passes: ['General entry', 'General entry'],
  lines: [
    { n: '2 General entry', p: '₹1,798' },
    { n: 'Fees and GST', p: '₹106' },
  ],
  total: '₹1,904',
};
const amount = (text: unknown): number => Number(String(text).replace(/[^0-9]/g, ''));

function Plain({
  children,
  onPress,
}: {
  readonly children: string;
  readonly onPress: () => void;
}): React.JSX.Element {
  return (
    <Tap
      onPress={onPress}
      style={{
        alignSelf: 'center',
        justifyContent: 'center',
        minHeight: 48,
        marginTop: 10,
        paddingHorizontal: 12,
      }}
    >
      <T style={{ color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
        {children}
      </T>
    </Tap>
  );
}

/**
 * 42 Ask for a refund. 42A Too late to ask.
 * Someone on the team checks it, so nothing is paid back or cancelled here.
 * Changed from the approved picture and matches the website. Look not approved yet.
 */
export function RefundAsk({
  order = SAMPLE,
  sent = {},
  off = {},
  refundable = true,
  postponed,
  back = nav.back,
  toSend,
  done,
}: RefundAskProps): React.JSX.Element {
  const E = eventFor(order.ev);
  const passes = order.passes as string[];
  const table = passes[0]?.startsWith('Table') === true;
  const free = askable(passes.length, sent, off);
  const [picked, setPicked] = React.useState(free[0] ?? 1);
  const [why, setWhy] = React.useState('');
  const [bad, setBad] = React.useState('');
  const price: Record<string, number> = { 'General entry': E.P[0], Couple: E.P[1], VIP: E.P[2] };
  const fee = (order.lines as { n: string; p: string }[]).find((l) => l.n === 'Fees and GST');
  const worth = passValues(
    passes.map((kind) => price[kind] ?? amount(order.total)),
    amount(order.total) - amount(fee?.p ?? 0),
  );
  const friend =
    toSend ??
    (() => {
      nav.go('SendPass');
    });
  const send = (): void => {
    if (!why.trim()) {
      setBad('Tell us why first.');
      return;
    }
    if (done) done(picked);
    else nav.go('RefundStatus', { props: { order, pass: picked } });
  };

  const closed = (
    <>
      <Box style={{ ...DARK, paddingVertical: 22, paddingHorizontal: 24 }}>
        <T style={{ color: '#fff', fontSize: 20, fontWeight: '600' }}>
          It’s too late to ask for this night
        </T>
        <T style={{ marginTop: 8, color: '#F0E8E5', fontSize: 16, lineHeight: 24 }}>
          {E.refund.replace('You can ask', 'You could ask')}
        </T>
      </Box>
      <Cta onPress={friend} style={{ marginTop: 24 }}>
        Send your pass to a friend
      </Cta>
      <Plain
        onPress={() => {
          nav.go('Help');
        }}
      >
        Get help
      </Plain>
    </>
  );

  const tables = (
    <Box style={{ ...DARK, padding: 24 }}>
      <T style={{ color: '#fff', fontSize: 20, fontWeight: '600' }}>[TABLE DEPOSIT REFUND RULE]</T>
      <T style={{ marginTop: 8, color: '#F0E8E5', fontSize: 16, lineHeight: 24 }}>
        Whether a table deposit comes back, and until when, is still to be decided.
      </T>
    </Box>
  );

  const form = (
    <>
      <T style={{ marginBottom: 18, color: '#F0E8E5', fontSize: 17, lineHeight: 25.5 }}>
        {postponed
          ? 'This night is postponed. Tell us what you need, and our team replies in Help.'
          : `Our team checks it against this night’s refund rule, then replies in Help. ${String(E.refund)}`}
      </T>
      <Box label="Which pass" role="radiogroup" style={DARK}>
        {passes.map((kind, i) => {
          const pass = i + 1;
          const no = !free.includes(pass);
          const on = pass === picked && !no;
          return (
            <Tap
              key={pass}
              role="radio"
              on={on}
              disabled={no}
              onPress={() => {
                setPicked(pass);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 16,
                minHeight: 76,
                paddingVertical: 10,
                paddingHorizontal: 20,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: 'rgba(255,255,255,.16)',
                opacity: no ? 0.55 : 1,
              }}
            >
              <Box
                quiet
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  borderWidth: on ? 8 : 2,
                  borderColor: on ? '#FF6B3F' : 'rgba(255,255,255,.7)',
                  backgroundColor: on ? '#fff' : 'transparent',
                }}
              />
              <Box style={{ flex: 1 }}>
                <T style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>
                  {passes.length > 1 ? `Pass ${String(pass)}` : 'Your pass'}
                </T>
                <T style={{ marginTop: 2, color: '#EDE4E1', fontSize: 15 }}>
                  {off[pass] ? 'Already refunded' : sent[pass] ? 'Sent. Take it back first.' : kind}
                </T>
              </Box>
              <T style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>
                {rupees(worth[i] ?? 0)}
              </T>
            </Tap>
          );
        })}
      </Box>
      <T
        style={{ marginTop: 22, marginBottom: 10, color: '#fff', fontSize: 17, fontWeight: '600' }}
      >
        Why do you need a refund?
      </T>
      <Field
        label="Why do you need a refund?"
        multiline
        maxLength={2000}
        value={why}
        placeholder="A sentence or two is enough"
        onChange={(text) => {
          setWhy(text);
          setBad('');
        }}
        style={{
          minHeight: 120,
          paddingVertical: 16,
          paddingHorizontal: 18,
          borderRadius: 20,
          backgroundColor: 'rgba(0,0,0,.36)',
          boxShadow: bad ? 'inset 0 0 0 2px #fff' : 'none',
          color: '#fff',
          fontSize: 17,
          lineHeight: 24.6,
          textAlignVertical: 'top',
        }}
      />
      <Box live style={{ marginTop: 8, minHeight: 22 }}>
        <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>{bad}</T>
      </Box>
      <Cta onPress={send} style={{ marginTop: 8 }}>
        Send request
      </Cta>
      <T
        style={{
          marginTop: 14,
          color: '#F0E8E5',
          fontSize: 15,
          lineHeight: 21.8,
          textAlign: 'center',
        }}
      >
        {postponed
          ? 'You keep your pass until a refund is approved.'
          : 'Your pass keeps working until a refund is approved.'}
      </T>
      <Plain onPress={friend}>Send a pass to a friend instead</Plain>
    </>
  );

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
        <TopBar title="Ask for a refund" onBack={back} backLabel="Back to your order" />
        <Box style={{ marginTop: 26 }}>{table ? tables : refundable ? form : closed}</Box>
      </Scroll>
    </Page>
  );
}
