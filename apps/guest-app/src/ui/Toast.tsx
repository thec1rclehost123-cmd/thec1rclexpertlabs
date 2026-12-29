import * as React from 'react';

import { Box } from './Box';
import { Icon } from './Icon';
import { safeTop } from './safe';
import { T } from './T';

/** A short message at the top. Give it a new `key` for each message. */
export function Toast({
  text,
  bad,
}: {
  readonly text: string;
  /** Something didn't work: a cross instead of a tick. */
  readonly bad?: boolean;
}): React.JSX.Element {
  return (
    <Box
      live
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        top: safeTop(54),
        zIndex: 90,
        pointerEvents: 'none',
        alignItems: 'center',
      }}
    >
      <Box
        blur={20}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          minHeight: 52,
          paddingVertical: 10,
          paddingRight: 18,
          paddingLeft: 12,
          borderRadius: 26,
          backgroundColor: 'rgba(28,28,28,.94)',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12),0 12px 30px rgba(0,0,0,.5)',
          animation: 'toast 2.6s cubic-bezier(.2,.8,.2,1) both',
        }}
      >
        <Box
          quiet
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: '#FF4400',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={bad ? 'close' : 'check'} size={16} color="#000" weight={2.6} />
        </Box>
        <T style={{ color: '#fff', fontSize: 16, fontWeight: '500', flexShrink: 1 }}>{text}</T>
      </Box>
    </Box>
  );
}
