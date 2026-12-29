import * as React from 'react';

import { Box } from './Box';
import { Img } from './Img';
import { T } from './T';
import { GLOW, ORANGE, Tap } from './Tap';

import type { Look } from './style';

export type EmptyKind =
  'tickets' | 'past' | 'saved' | 'notifs' | 'search' | 'error' | 'offline' | 'city' | 'slip';

export interface EmptyStateProps {
  readonly kind?: EmptyKind | (string & {});
  readonly head: string;
  readonly text: string;
  /** Main button: goes to a screen (`href`) or runs `go`. */
  readonly cta?: string;
  readonly href?: string;
  readonly go?: () => void;
  /** Second, quieter button. */
  readonly cta2?: string;
  readonly href2?: string;
  readonly go2?: () => void;
  readonly chips?: readonly string[];
  readonly pick?: (chip: string) => void;
  /** Opens a suggested event. Without it no events are suggested. */
  readonly open?: (id: string) => void;
  readonly sugs?: boolean;
  readonly pad?: Look;
}

const SHAPE: Record<string, 'rows' | 'list' | 'grid' | 'cards'> = {
  saved: 'grid',
  notifs: 'list',
  search: 'list',
  slip: 'list',
  error: 'cards',
  offline: 'cards',
  city: 'cards',
};

const EVENTS = {
  room: { name: 'Red Room', date: 'Fri, 18 Dec', img: 'img/poster-red-room.jpg' },
  signal: { name: 'No Signal', date: 'Sun, 20 Dec', img: 'img/poster-no-signal.jpg' },
  eclipse: { name: 'Eclipse', date: 'Sat, 26 Dec', img: 'img/poster-eclipse.jpg' },
  neon: { name: 'Neon District', date: 'Thu, 31 Dec', img: 'img/poster-neon-district.jpg' },
};

const FADE = 'linear-gradient(180deg,#000 0,#000 22%,transparent 78%)';
const LINE = 'rgba(255,255,255,.13)';
const PLATE = 'rgba(255,255,255,.075)';
const rise = (delay: number): string =>
  `esIn .6s cubic-bezier(.2,.8,.2,1) ${String(delay)}s backwards`;

function Ghosts({
  kind,
  small,
}: {
  readonly kind: string;
  readonly small: boolean;
}): React.JSX.Element {
  const shape = SHAPE[kind] ?? 'rows';
  const line = (width: Look['width'], height: number, top = 0, opacity = 1): React.JSX.Element => (
    <Box
      style={{ width, height, marginTop: top, opacity, borderRadius: 6, backgroundColor: LINE }}
    />
  );
  const items = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  const thumb = kind === 'notifs' ? 44 : 52;
  if (shape === 'rows')
    return (
      <Box quiet fade={FADE} style={{ height: 250, alignSelf: 'stretch', overflow: 'hidden' }}>
        {items(3).map((i) => (
          <Box
            key={i}
            style={{
              flexDirection: 'row',
              gap: 12,
              padding: 12,
              borderRadius: 18,
              marginBottom: 10,
              backgroundColor: PLATE,
              animation: rise(i * 0.06),
            }}
          >
            <Box
              style={{
                width: 64,
                height: 84,
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,.1)',
              }}
            />
            <Box style={{ flex: 1, paddingTop: 8 }}>
              {line('72%', 12)}
              {line('46%', 10, 10, 0.6)}
              <Box
                style={{
                  width: 84,
                  height: 22,
                  borderRadius: 11,
                  marginTop: 14,
                  opacity: 0.55,
                  backgroundColor: LINE,
                }}
              />
            </Box>
          </Box>
        ))}
      </Box>
    );
  if (shape === 'list')
    return (
      <Box
        quiet
        fade={FADE}
        style={{
          height: small ? 120 : 230,
          alignSelf: 'stretch',
          overflow: 'hidden',
          paddingHorizontal: 4,
        }}
      >
        {items(small ? 2 : 4).map((i) => (
          <Box
            key={i}
            style={{
              flexDirection: 'row',
              gap: 12,
              alignItems: 'center',
              marginBottom: 16,
              animation: rise(i * 0.06),
            }}
          >
            <Box
              style={{
                width: thumb,
                height: thumb,
                borderRadius: kind === 'notifs' ? 22 : 10,
                backgroundColor: PLATE,
              }}
            />
            <Box style={{ flex: 1 }}>
              {line((['70%', '58%', '66%', '50%'] as const)[i], 11)}
              {line('38%', 9, 9, 0.6)}
            </Box>
          </Box>
        ))}
      </Box>
    );
  if (shape === 'grid')
    return (
      <Box
        quiet
        fade={FADE}
        style={{
          height: 260,
          alignSelf: 'stretch',
          overflow: 'hidden',
          flexDirection: 'row',
          gap: 10,
        }}
      >
        {items(2).map((i) => (
          <Box key={i} style={{ flex: 1, gap: 10 }}>
            {items(2).map((j) => (
              <Box
                key={j}
                style={{
                  aspectRatio: 3 / 4,
                  borderRadius: 16,
                  backgroundColor: PLATE,
                  animation: rise((i + 2 * j) * 0.06),
                }}
              />
            ))}
          </Box>
        ))}
      </Box>
    );
  return (
    <Box
      quiet
      fade={FADE}
      style={{
        height: 230,
        alignSelf: 'stretch',
        overflow: 'hidden',
        marginRight: -20,
        flexDirection: 'row',
        gap: 12,
      }}
    >
      {items(2).map((i) => (
        <Box
          key={i}
          style={{
            width: 236,
            height: 300,
            flexShrink: 0,
            borderRadius: 22,
            backgroundColor: PLATE,
            animation: rise(i * 0.06),
          }}
        >
          <Box
            style={{
              position: 'absolute',
              left: 18,
              bottom: 46,
              width: '60%',
              height: 14,
              borderRadius: 6,
              backgroundColor: LINE,
            }}
          />
          <Box
            style={{
              position: 'absolute',
              left: 18,
              bottom: 24,
              width: '36%',
              height: 10,
              borderRadius: 6,
              backgroundColor: LINE,
              opacity: 0.6,
            }}
          />
        </Box>
      ))}
    </Box>
  );
}

/** What a list shows when it has nothing in it, or could not load. */
export function EmptyState({
  kind = 'tickets',
  head,
  text,
  cta,
  href,
  go,
  cta2,
  href2,
  go2,
  chips = [],
  pick,
  open,
  sugs = true,
  pad,
}: EmptyStateProps): React.JSX.Element {
  const small = kind === 'slip';
  const shape = SHAPE[kind] ?? 'rows';
  const lift = { rows: -56, list: small ? -24 : -44, grid: -84, cards: -50 }[shape];
  const picks =
    kind === 'saved'
      ? (['room', 'neon', 'signal'] as const)
      : (['room', 'signal', 'eclipse'] as const);
  return (
    <Box
      style={{
        width: '100%',
        paddingTop: small ? 20 : 24,
        paddingHorizontal: small ? 16 : 20,
        paddingBottom: small ? 24 : 30,
        alignItems: 'center',
        ...pad,
      }}
    >
      <Ghosts kind={kind} small={small} />
      <Box style={{ marginTop: lift, alignItems: 'center' }}>
        <T
          heading
          style={{
            color: '#fff',
            fontSize: small ? 19 : 22,
            lineHeight: small ? 23 : 26,
            fontWeight: '700',
            letterSpacing: -0.33,
            textAlign: 'center',
            animation: rise(0.12),
          }}
        >
          {head}
        </T>
        <T
          style={{
            marginTop: 8,
            maxWidth: 300,
            fontSize: small ? 14 : 15,
            lineHeight: small ? 20 : 22,
            color: '#A1A1A6',
            textAlign: 'center',
            animation: rise(0.18),
          }}
        >
          {text}
        </T>
      </Box>
      {chips.length ? (
        <Box
          style={{
            marginTop: 20,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 8,
            animation: rise(0.24),
          }}
        >
          {chips.map((chip) => (
            <Tap
              key={chip}
              onPress={() => {
                pick?.(chip);
              }}
              style={{
                height: 44,
                paddingHorizontal: 18,
                borderRadius: 22,
                backgroundColor: '#1C1C1E',
                justifyContent: 'center',
              }}
            >
              <T style={{ color: '#fff', fontSize: 15, fontWeight: '500' }}>{chip}</T>
            </Tap>
          ))}
        </Box>
      ) : null}
      <Box
        style={{
          marginTop: chips.length ? 12 : 22,
          alignItems: 'center',
          gap: 6,
          animation: rise(0.24),
        }}
      >
        {cta ? (
          <Tap
            {...(go ? { onPress: go } : { to: href })}
            style={{
              height: 50,
              paddingHorizontal: 28,
              borderRadius: 25,
              backgroundColor: ORANGE,
              boxShadow: GLOW,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>{cta}</T>
          </Tap>
        ) : null}
        {cta2 ? (
          <Tap
            {...(go2 ? { onPress: go2 } : { to: href2 })}
            style={{
              height: 44,
              paddingHorizontal: 20,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <T style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>{cta2}</T>
          </Tap>
        ) : null}
      </Box>
      {sugs && !small && open ? (
        <Box style={{ alignSelf: 'stretch', marginTop: 40, animation: rise(0.32) }}>
          <T
            style={{
              color: '#fff',
              fontSize: 17,
              fontWeight: '600',
              letterSpacing: -0.17,
              marginBottom: 12,
            }}
          >
            {kind === 'saved' ? 'You might like' : 'Coming up in Pune'}
          </T>
          <Box style={{ flexDirection: 'row', gap: 10 }}>
            {picks.map((id) => {
              const e = EVENTS[id];
              return (
                <Tap
                  key={id}
                  label={`Open ${e.name}`}
                  onPress={() => {
                    open(id);
                  }}
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Box
                    style={{
                      aspectRatio: 3 / 4,
                      borderRadius: 14,
                      overflow: 'hidden',
                      backgroundColor: '#1A1A1A',
                    }}
                  >
                    <Img src={e.img} at="50% 0" style={{ width: '100%', height: '100%' }} />
                  </Box>
                  <T
                    lines={1}
                    style={{
                      color: '#fff',
                      marginTop: 8,
                      fontSize: 14,
                      fontWeight: '600',
                      overflow: 'hidden',
                    }}
                  >
                    {e.name}
                  </T>
                  <T style={{ marginTop: 1, fontSize: 12, color: '#8E8E93' }}>{e.date}</T>
                </Tap>
              );
            })}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
