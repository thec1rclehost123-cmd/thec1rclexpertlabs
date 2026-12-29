import { Barcode, Box, Dash, Img, T, lettering } from '@/ui';

import type { Sample } from '@/data/demo';
import type { Look } from '@/ui';
import type * as React from 'react';

export interface StubProps {
  readonly event: Sample;
  readonly name: string;
  readonly sub: string;
  /** Colour of the lower part. */
  readonly paper?: string;
  /** Hides the words, for the tickets behind the first one. */
  readonly blank?: boolean;
  /** How much darker, 0 to 1. */
  readonly dim?: number;
  /** Grey, for a ticket that is gone. */
  readonly spent?: boolean | undefined;
  readonly style?: Look;
}

/** A small paper ticket with the event's poster. 166 by 218. */
export function Stub({
  event: E,
  name,
  sub,
  paper = '#fff',
  blank,
  dim = 0,
  spent,
  style,
}: StubProps): React.JSX.Element {
  const words: Look = { opacity: blank ? 0 : 1, transition: 'opacity .25s ease-out' };
  return (
    <Box
      quiet
      style={{
        width: 166,
        height: 218,
        filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.55))',
        ...style,
      }}
    >
      <Box
        notch={[7, 158]}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: '#1A0206',
          ...(spent ? { filter: 'grayscale(1) brightness(.7)' } : null),
        }}
      >
        <Box
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 158,
            overflow: 'hidden',
          }}
        >
          <Img src={E.img} style={{ position: 'absolute', left: -22, top: -34, width: 210 }} />
          <Box style={words}>
            {E.lamp ? (
              <T
                quiet
                oneLine
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 48,
                  transform: 'scaleY(1.12)',
                  transformOrigin: '50% 0',
                  color: '#FFE3DB',
                  fontFamily: 'SixCaps',
                  fontSize: 88,
                  lineHeight: 88,
                  textAlign: 'center',
                  textShadow: '0 0 12px rgba(255,60,60,.8)',
                }}
              >
                RED LAMP
              </T>
            ) : null}
            {E.ttl ? (
              <T
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 48,
                  width: 390,
                  transform: 'scale(0.426)',
                  transformOrigin: '0 0',
                  color: '#fff',
                  fontWeight: '400',
                  textAlign: 'center',
                  ...lettering(E.tf),
                }}
              >
                {E.ttl}
              </T>
            ) : null}
          </Box>
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#000',
              opacity: dim,
              transition: 'opacity .3s ease-out',
            }}
          />
        </Box>
        <Box
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            left: 0,
            height: 60,
            background: paper,
            paddingHorizontal: 14,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
          }}
        >
          <Box style={{ ...words, flexShrink: 1 }}>
            <T
              lines={1}
              style={{
                color: '#000',
                fontSize: 17,
                lineHeight: 18.7,
                fontWeight: '700',
                letterSpacing: -0.14,
              }}
            >
              {name}
            </T>
            <T
              lines={1}
              style={{
                marginTop: 3,
                color: '#000',
                fontSize: 13,
                lineHeight: 15.6,
                fontWeight: '500',
              }}
            >
              {sub}
            </T>
          </Box>
          <Barcode code={2} box={[46, 32]} width={46} height={32} color="#000" />
          <Dash edge="top" width={2} color="rgba(0,0,0,.45)" />
        </Box>
      </Box>
    </Box>
  );
}
