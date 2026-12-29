import React from 'react';
import Base from '../ui/Base.jsx';

// Phone tab bar
export default class PhoneTabs extends Base {
  renderVals() {
    const go = this.props.go;
    const tell = (t) => this.props.tell && this.props.tell(t);
    const a = this.props.active ?? 'home';
    const on = a === 'explore' ? 'home' : a;
    const T = [
      ['home', 'Home', 'M4 10.500L12 4l8 6.500V20h-5.500v-5.500h-5V20H4z'],
      [
        'hosts',
        'Hosts',
        'M15.500 20v-1.500a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4V20M9.500 10.800a3.400 3.400 0 1 0 0-6.800a3.400 3.400 0 0 0 0 6.800zM20.500 20v-1.500a4 4 0 0 0-3-3.850M15.500 4.200a3.400 3.400 0 0 1 0 6.500',
      ],
      ['tickets', 'Tickets', 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2m0 2v2m0 2v2'],
      [
        'profile',
        'Profile',
        'M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0zM15 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0zM6.500 18.800c.6-2.300 2.300-3.300 5.500-3.300s4.900 1 5.500 3.300',
      ],
    ];
    return {
      tabs: T.map((t) => {
        const is = t[0] === on;
        return {
          n: t[1],
          d: t[2],
          cur: is ? 'page' : 'false',
          bg: is ? '#fff' : 'transparent',
          c: is ? '#111' : '#BDBDBD',
          sh: is ? '0 0 18px rgba(255,255,255,.26)' : 'none',
          go: () => (go ? go(t[0]) : tell(t[1])),
        };
      }),
    };
  }

  render() {
    const { tabs } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div style={{ padding: '24px 16px 20px', boxSizing: 'border-box' }}>
          <nav
            aria-label="Main"
            style={{
              width: '316px',
              maxWidth: '100%',
              height: '62px',
              margin: '0 auto',
              boxSizing: 'border-box',
              borderRadius: '31px',
              background: 'rgba(18,17,17,.93)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14),0 12px 34px rgba(0,0,0,.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 18px',
            }}
          >
            {tabs.map((t, i) => (
              <button
                key={i}
                type="button"
                onClick={t.go}
                aria-label={t.n}
                aria-current={t.cur}
                style={{
                  border: '0',
                  padding: '0',
                  cursor: 'pointer',
                  width: '48px',
                  height: '48px',
                  borderRadius: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: t.bg,
                  color: t.c,
                  boxShadow: t.sh,
                }}
              >
                <svg
                  aria-hidden="true"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ display: 'block' }}
                >
                  <path d={t.d} />
                </svg>
              </button>
            ))}
          </nav>
        </div>
      </div>
    );
  }
}
