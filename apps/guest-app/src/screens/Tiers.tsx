import { rupees } from '@/data/event';
import { extrasOf } from '@/data/extras';
import { MAX_ORDER, canAdd } from '@/data/limits';
import { nav } from '@/nav/nav';
import { Checkout } from '@/screens/Checkout';
import { Extras } from '@/screens/Extras';
import { Stub } from '@/screens/parts/Stub';
import { Screen } from '@/screens/Screen';
import { Waitlist } from '@/screens/Waitlist';
import { BottomBar, Box, Cta, Icon, Layer, Num, Page, Reveal, Scroll, T, Tap, TopBar } from '@/ui';

import type { Sample } from '@/data/demo';
import type { Picked } from '@/data/extras';
import type { IconName } from '@/ui';
import type * as React from 'react';

type Id = 'ga' | 'cp' | 'vip';

interface State {
  /** The tickets picked so far, in order. */
  hand: Id[];
  waiting: boolean;
  /** The step on top of this one. */
  at: '' | 'extras' | 'pay' | 'wait';
  open: string;
  extras: Picked;
}

const PAPER: Record<Id, string> = { ga: '#FFFFFF', cp: '#FFB394', vip: '#FF6B3F' };
const SHORT: Record<Id, [string, string]> = {
  ga: ['General', 'Admit one'],
  cp: ['Couple', 'Admit two'],
  vip: ['VIP', 'Admit one'],
};
const PAGE_IN = { animation: 'page .32s cubic-bezier(.2,.8,.2,1)' };

/** Where ticket `i` lies when `n` are fanned out. The newest is on top. */
const lie = (i: number, n: number): { transform: string; opacity: number; dim: number } => {
  if (i >= n) {
    const ghost = n === 0 && i === 0;
    return {
      transform: ghost ? 'scale(.96)' : 'translateY(90px) scale(.9)',
      opacity: ghost ? 0.3 : 0,
      dim: 0,
    };
  }
  const d = n - 1 - i;
  const turn = n === 1 ? 0 : ((n === 2 ? [-6, 9] : [-2, 10, -12, 14, -16])[d] ?? 18);
  const slide = n === 1 ? 0 : ((n === 2 ? [-40, 44] : [0, 50, -50, 62, -58])[d] ?? 62);
  return {
    transform: `translate(${slide}px,${-d * 3}px) rotate(${turn}deg) scale(${1 - d * 0.035})`,
    opacity: d < 6 ? 1 : 0,
    dim: Math.min(d * 0.14, 0.5),
  };
};

function Fact({
  icon,
  children,
}: {
  readonly icon: IconName;
  readonly children: string;
}): React.JSX.Element {
  return (
    <Box style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 }}>
      <Icon name={icon} size={18} />
      <T
        lines={1}
        style={{ color: '#fff', fontSize: 16, lineHeight: 20.8, fontWeight: '500', flexShrink: 1 }}
      >
        {children}
      </T>
    </Box>
  );
}

interface RowProps {
  readonly name: string;
  readonly about: string;
  readonly open: boolean;
  readonly onOpen: () => void;
  readonly background?: string;
  readonly grey?: boolean;
  readonly line: React.ReactNode;
  readonly children: React.ReactNode;
}

/** One kind of ticket. Tapping its name explains it. */
function Row({
  name,
  about,
  open,
  onOpen,
  background = '#1A1A1A',
  grey,
  line,
  children,
}: RowProps): React.JSX.Element {
  return (
    <Box style={{ borderRadius: 24, background, transition: 'background .2s ease-out' }}>
      <Box
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          minHeight: 74,
          paddingRight: 14,
          paddingLeft: 18,
        }}
      >
        <Tap
          label={`About ${name}`}
          onPress={onOpen}
          expanded={open}
          style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center', paddingVertical: 12 }}
        >
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T
              style={{
                color: grey ? '#B8B8B8' : '#fff',
                fontSize: 18,
                fontWeight: '600',
                letterSpacing: -0.14,
                flexShrink: 1,
              }}
            >
              {name}
            </T>
            <Icon
              name="down"
              size={20}
              style={{
                transform: `rotate(${open ? 180 : 0}deg)`,
                transition: 'transform .25s cubic-bezier(.2,.8,.2,1)',
              }}
            />
          </Box>
          <T style={{ marginTop: 3, color: grey ? '#B8B8B8' : '#D6CCC8', fontSize: 15 }}>{line}</T>
        </Tap>
        {children}
      </Box>
      <Reveal open={open}>
        <T
          style={{
            paddingHorizontal: 18,
            paddingBottom: 17,
            color: '#E6DCD9',
            fontSize: 15,
            lineHeight: 21.8,
          }}
        >
          {about}
        </T>
      </Reveal>
    </Box>
  );
}

const ROUND = {
  width: 44,
  height: 44,
  borderRadius: 22,
  alignItems: 'center',
  justifyContent: 'center',
};

interface CountProps {
  readonly name: string;
  readonly count: number;
  readonly can: boolean;
  readonly less: () => void;
  readonly more: () => void;
}

function Count({ name, count, can, less, more }: CountProps): React.JSX.Element {
  const opacity = can ? 1 : 0.35;
  if (!count)
    return (
      <Tap
        label={`Add ${name}`}
        onPress={more}
        style={{
          minHeight: 44,
          minWidth: 76,
          paddingHorizontal: 18,
          borderRadius: 22,
          backgroundColor: 'rgba(255,255,255,.14)',
          opacity,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>Add</T>
      </Tap>
    );
  return (
    <Box style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Tap
        label={`Remove one ${name}`}
        onPress={less}
        style={{ ...ROUND, backgroundColor: 'rgba(255,255,255,.14)' }}
      >
        <Icon name="minus" size={20} />
      </Tap>
      <Box live label={String(count)} style={{ width: 36 }}>
        <Num
          value={count}
          style={{
            color: '#fff',
            textAlign: 'center',
            fontSize: 19,
            fontWeight: '600',
            fontVariant: ['tabular-nums'],
          }}
        />
      </Box>
      <Tap
        label={`Add one ${name}`}
        onPress={more}
        style={{
          ...ROUND,
          backgroundColor: '#FF6B3F',
          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
          opacity,
        }}
      >
        <Icon name="plus" size={20} />
      </Tap>
    </Box>
  );
}

function OtherWay({
  name,
  note,
  to,
  line,
}: {
  readonly name: string;
  readonly note: string;
  readonly to: string;
  readonly line?: boolean;
}): React.JSX.Element {
  return (
    <Tap
      to={to}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 64,
        paddingRight: 16,
        paddingLeft: 18,
        borderTopWidth: line ? 1 : 0,
        borderTopColor: 'rgba(255,255,255,.1)',
      }}
    >
      <Box style={{ flexShrink: 1, paddingVertical: 8 }}>
        <T style={{ color: '#fff', fontSize: 17, fontWeight: '600', letterSpacing: -0.14 }}>
          {name}
        </T>
        <T style={{ marginTop: 2, color: '#C8C8C8', fontSize: 15 }}>{note}</T>
      </Box>
      <Icon name="forward" size={20} />
    </Tap>
  );
}

/** 8 Choose tickets */
export class Tiers extends Screen<{ ev?: Sample; back?: () => void }, State> {
  override state: State = {
    // A free ticket is one for each person, so only paid nights open with two.
    hand: this.evOf(this.props.ev).P[0] ? ['ga', 'ga'] : ['ga'],
    waiting: false,
    at: '',
    open: '',
    extras: {},
  };

  to = (at: State['at']) => (): void => {
    this.setState({ at });
  };

  override render(): React.JSX.Element {
    const { ev, back } = this.props;
    const { at, extras, hand, open, waiting } = this.state;
    const E = this.evOf(ev);
    const n = hand.length;
    const price: Record<Id, number> = { ga: E.P[0], cp: E.P[1], vip: E.P[2] };
    const total = hand.reduce((sum, id) => sum + price[id], 0);
    const cart = { ga: 0, cp: 0, vip: 0 };
    for (const id of hand) cart[id] += 1;
    const sellsExtras = extrasOf(E.id).length > 0;

    const about = (id: string): { open: boolean; onOpen: () => void } => ({
      open: open === id,
      onOpen: () => {
        this.setState({ open: open === id ? '' : id });
      },
    });
    const count = (id: Id, name: string): React.JSX.Element => {
      const can = canAdd({ price: price[id], ...(id === 'vip' ? { left: 3 } : null) }, cart[id], n);
      return (
        <Count
          name={name}
          count={cart[id]}
          can={can}
          less={() => {
            const last = hand.lastIndexOf(id);
            this.setState({ hand: hand.filter((_, i) => i !== last) });
          }}
          more={() => {
            if (can) this.setState({ hand: [...hand, id] });
          }}
        />
      );
    };
    const tint = (id: Id): string => (cart[id] ? (E.lamp ? '#4A0A16' : '#333333') : '#1A1A1A');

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
              height: 520,
              background: E.grad,
            }}
          />
          <Box style={{ paddingHorizontal: 16 }}>
            <TopBar title="Choose tickets" onBack={back ?? nav.back} />
            <Box style={{ height: 272, marginTop: 8 }}>
              {Array.from({ length: MAX_ORDER }, (_, i) => {
                const { transform, opacity, dim } = lie(i, n);
                const id = hand[i] ?? 'ga';
                return (
                  <Stub
                    key={i}
                    event={E}
                    name={SHORT[id][0]}
                    sub={SHORT[id][1]}
                    paper={PAPER[id]}
                    blank={i < n - 1}
                    dim={dim}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 20,
                      marginLeft: -83,
                      transformOrigin: '50% 115%',
                      transform,
                      opacity,
                      transition: 'transform .42s cubic-bezier(.2,.8,.2,1),opacity .2s ease-out',
                    }}
                  />
                );
              })}
            </Box>
            <Box style={{ alignItems: 'center', gap: 8 }}>
              <Box style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>
                <Fact icon="calendar">{E.date}</Fact>
                <Fact icon="clock">{E.time}</Fact>
              </Box>
              <Fact icon="pin">{E.venue}</Fact>
            </Box>

            <Box style={{ marginTop: 24, gap: 8 }}>
              <Row
                name="General entry"
                about="One person. Walk in any time before 1 AM and stay till close."
                background={tint('ga')}
                line={`${E.pga}, in before 1 AM`}
                {...about('ga')}
              >
                {count('ga', 'General entry')}
              </Row>
              <Row
                name="Couple"
                about="Two people on one ticket. Arrive together, before 1 AM."
                background={tint('cp')}
                line={`${E.pcp}, entry for two`}
                {...about('cp')}
              >
                {count('cp', 'Couple')}
              </Row>
              <Row
                name="VIP"
                about="One person. Skip the line, come in any time, and get the raised deck by the booth."
                background={tint('vip')}
                line={
                  <>
                    {E.pvip}, <T style={{ color: '#FF6A33', fontWeight: '600' }}>3 left</T>
                  </>
                }
                {...about('vip')}
              >
                {count('vip', 'VIP')}
              </Row>
              <Row
                name="Early bird"
                about="The same as General entry at a lower price. We'll message you if one frees up."
                grey
                line={`${E.peb}, sold out`}
                {...about('eb')}
              >
                <Tap
                  onPress={this.to('wait')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    minHeight: 44,
                    paddingHorizontal: 18,
                    borderRadius: 22,
                    backgroundColor: waiting ? '#fff' : 'transparent',
                    boxShadow: waiting ? 'none' : 'inset 0 0 0 1.5px rgba(255,255,255,.4)',
                  }}
                >
                  {waiting ? <Icon name="check" size={18} color="#000" /> : null}
                  <T style={{ color: waiting ? '#000' : '#fff', fontSize: 16, fontWeight: '600' }}>
                    {waiting ? 'On the waitlist' : 'Join waitlist'}
                  </T>
                </Tap>
              </Row>
            </Box>
            {E.lamp ? (
              <Box style={{ marginTop: 8, borderRadius: 24, backgroundColor: '#1A1A1A' }}>
                <OtherWay name="Guestlist" note="Free before 11 PM" to="Guestlist" />
                <OtherWay name="VIP tables" note="From ₹15,000 for 4" to="Tables" line />
              </Box>
            ) : null}
          </Box>
        </Scroll>
        <BottomBar>
          {n ? (
            <Cta onPress={this.to(sellsExtras ? 'extras' : 'pay')} amount={rupees(total)}>
              {n === MAX_ORDER ? `Checkout, ${MAX_ORDER} max` : 'Checkout'}
            </Cta>
          ) : (
            <Box
              style={{
                minHeight: 64,
                borderRadius: 32,
                backgroundColor: '#1A1A1A',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <T style={{ color: '#C8C8C8', fontSize: 17, fontWeight: '500' }}>
                Add a ticket to continue
              </T>
            </Box>
          )}
        </BottomBar>
        {at === 'extras' ? (
          <Layer onBack={this.to('')} style={PAGE_IN}>
            <Extras
              ev={ev}
              cart={cart}
              picked={extras}
              onPick={(next) => {
                this.setState({ extras: next });
              }}
              back={this.to('')}
              next={this.to('pay')}
            />
          </Layer>
        ) : null}
        {at === 'pay' ? (
          <Layer onBack={this.to(sellsExtras ? 'extras' : '')} style={PAGE_IN}>
            <Checkout
              ev={ev ?? null}
              cart={cart}
              extras={extras}
              back={this.to(sellsExtras ? 'extras' : '')}
            />
          </Layer>
        ) : null}
        {at === 'wait' ? (
          <Layer onBack={this.to('')} style={{ background: '#1C0308' }}>
            <Waitlist
              ev={ev ?? null}
              joined={waiting}
              done={(on: boolean) => {
                this.setState({ at: '', waiting: on });
              }}
            />
          </Layer>
        ) : null}
      </Page>
    );
  }
}
