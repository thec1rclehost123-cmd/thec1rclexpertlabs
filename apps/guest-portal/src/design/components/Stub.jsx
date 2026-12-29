import React from 'react';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import Poster from './Poster.jsx';

// One whole ticket: poster on top, white stub below
export default function Stub({ ev, name, sub, style }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '232px',
        height: '316px',
        textAlign: 'left',
        filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.6))',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '0',
          borderRadius: '16px',
          overflow: 'hidden',
          background: '#1A1A1A',
          ...ui.notch_m,
        }}
      >
        <div
          style={{ position: 'absolute', inset: '0 0 auto', height: '222px', overflow: 'hidden' }}
        >
          <Poster ev={ev} />
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 'auto 0 0',
            height: '94px',
            boxSizing: 'border-box',
            background: '#fff',
            color: '#000',
            borderTop: '2px dashed rgba(0,0,0,.45)',
            padding: '0 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '20px',
                lineHeight: '1.1',
                fontWeight: '700',
                letterSpacing: '-.008em',
              }}
            >
              {name}
            </div>
            <div
              style={{ fontSize: '14px', lineHeight: '1.3', fontWeight: '500', marginTop: '4px' }}
            >
              {sub}
            </div>
          </div>
          <Icon name="barm" />
        </div>
      </div>
    </div>
  );
}
