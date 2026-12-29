import React from 'react';

const ICONS = {
  heart: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" />
    </svg>
  ),
  share: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" />
    </svg>
  ),
  dots: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />
    </svg>
  ),
  flag: (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M6 21V4h11l-2 4 2 4H6" />
    </svg>
  ),
  pin: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M12 21s-7-6-7-11.500a7 7 0 0 1 14 0C19 15 12 21 12 21z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </svg>
  ),
  cal: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <rect x="4" y="5.500" width="16" height="14.500" rx="3" />
      <path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" />
    </svg>
  ),
  back: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  clock: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.500V12l3 2" />
    </svg>
  ),
  tick: (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M5 12.5l4.5 4.5L19 7.500" />
    </svg>
  ),
  down: (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  ),
  next: (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M9 5l7 7-7 7" />
    </svg>
  ),
  x: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  search: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <circle cx="11" cy="11" r="6.500" />
      <path d="M16 16l4.500 4.500" />
    </svg>
  ),
  plus: (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  minus: (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M5 12h14" />
    </svg>
  ),
  send: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  ),
  link: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200" />
    </svg>
  ),
  wallet: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <rect x="3.500" y="6" width="17" height="13" rx="3" />
      <path d="M3.500 10.500h17M15 15h2" />
    </svg>
  ),
  qr: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10" />
    </svg>
  ),
  list: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4 6.500h.010M4 12h.010M4 17.500h.010" />
    </svg>
  ),
  plan: (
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
      style={{ flexShrink: '0', display: 'block' }}
    >
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M4 14h7v6M14 4v6h6" />
    </svg>
  ),
  bars: (
    <svg
      aria-hidden="true"
      width="46"
      height="32"
      viewBox="0 0 46 32"
      preserveAspectRatio="none"
      fill="#000"
      style={{ display: 'block', flexShrink: '0' }}
    >
      <rect x="0" y="0" width="1" height="32" />
      <rect x="3" y="0" width="1" height="32" />
      <rect x="6.5" y="0" width="2" height="32" />
      <rect x="10.5" y="0" width="1" height="32" />
      <rect x="13" y="0" width="1" height="32" />
      <rect x="15.5" y="0" width="2" height="32" />
      <rect x="20" y="0" width="1.5" height="32" />
      <rect x="23" y="0" width="1" height="32" />
      <rect x="26.5" y="0" width="3" height="32" />
      <rect x="31.5" y="0" width="1.5" height="32" />
      <rect x="34.5" y="0" width="1" height="32" />
      <rect x="37.5" y="0" width="1" height="32" />
      <rect x="40" y="0" width="1.5" height="32" />
      <rect x="43.5" y="0" width="1" height="32" />
    </svg>
  ),
  barm: (
    <svg
      aria-hidden="true"
      width="58"
      height="46"
      viewBox="0 0 46 32"
      preserveAspectRatio="none"
      fill="#000"
      style={{ display: 'block', flexShrink: '0' }}
    >
      <rect x="0" y="0" width="1" height="32" />
      <rect x="3" y="0" width="1" height="32" />
      <rect x="6.5" y="0" width="2" height="32" />
      <rect x="10.5" y="0" width="1" height="32" />
      <rect x="13" y="0" width="1" height="32" />
      <rect x="15.5" y="0" width="2" height="32" />
      <rect x="20" y="0" width="1.5" height="32" />
      <rect x="23" y="0" width="1" height="32" />
      <rect x="26.5" y="0" width="3" height="32" />
      <rect x="31.5" y="0" width="1.5" height="32" />
      <rect x="34.5" y="0" width="1" height="32" />
      <rect x="37.5" y="0" width="1" height="32" />
      <rect x="40" y="0" width="1.5" height="32" />
      <rect x="43.5" y="0" width="1" height="32" />
    </svg>
  ),
  barl: (
    <svg
      aria-hidden="true"
      width="84"
      height="52"
      viewBox="0 0 46 32"
      preserveAspectRatio="none"
      fill="#000"
      style={{ display: 'block', flexShrink: '0' }}
    >
      <rect x="0" y="0" width="1" height="32" />
      <rect x="3" y="0" width="1" height="32" />
      <rect x="6.5" y="0" width="2" height="32" />
      <rect x="10.5" y="0" width="1" height="32" />
      <rect x="13" y="0" width="1" height="32" />
      <rect x="15.5" y="0" width="2" height="32" />
      <rect x="20" y="0" width="1.5" height="32" />
      <rect x="23" y="0" width="1" height="32" />
      <rect x="26.5" y="0" width="3" height="32" />
      <rect x="31.5" y="0" width="1.5" height="32" />
      <rect x="34.5" y="0" width="1" height="32" />
      <rect x="37.5" y="0" width="1" height="32" />
      <rect x="40" y="0" width="1.5" height="32" />
      <rect x="43.5" y="0" width="1" height="32" />
    </svg>
  ),
  barw: (
    <svg
      aria-hidden="true"
      width="100%"
      height="44"
      viewBox="0 0 46 32"
      preserveAspectRatio="none"
      fill="currentColor"
      style={{ display: 'block', flexShrink: '0' }}
    >
      <rect x="0" y="0" width="1" height="32" />
      <rect x="3" y="0" width="1" height="32" />
      <rect x="6.5" y="0" width="2" height="32" />
      <rect x="10.5" y="0" width="1" height="32" />
      <rect x="13" y="0" width="1" height="32" />
      <rect x="15.5" y="0" width="2" height="32" />
      <rect x="20" y="0" width="1.5" height="32" />
      <rect x="23" y="0" width="1" height="32" />
      <rect x="26.5" y="0" width="3" height="32" />
      <rect x="31.5" y="0" width="1.5" height="32" />
      <rect x="34.5" y="0" width="1" height="32" />
      <rect x="37.5" y="0" width="1" height="32" />
      <rect x="40" y="0" width="1.5" height="32" />
      <rect x="43.5" y="0" width="1" height="32" />
    </svg>
  ),
};

export const Icon = ({ name }) => ICONS[name];

export const Logo = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 44 44"
    width="44"
    height="44"
    style={{ display: 'block', flexShrink: '0', borderRadius: '50%', background: '#050101' }}
  >
    <circle cx="22" cy="22" r="21.4" fill="none" stroke="#5A1C0E" strokeWidth=".9" />
    <circle cx="22" cy="22" r="13.6" fill="#0A0201" stroke="#8E3A22" strokeWidth=".8" />
    <text
      x="22"
      y="17.600"
      textAnchor="middle"
      fontFamily="Inter,sans-serif"
      fontWeight="700"
      fontSize="3.600"
      letterSpacing=".9"
      fill="#B9A9A2"
    >
      THE
    </text>
    <text
      x="22"
      y="25.200"
      textAnchor="middle"
      fontFamily="Inter,sans-serif"
      fontWeight="900"
      fontSize="6.200"
      letterSpacing="-.2"
      fill="#FFE6D2"
      style={{ filter: 'drop-shadow(0 0 1.6px #FF6B3F)' }}
    >
      C1RCLE
    </text>
  </svg>
);

// The glowing orange bar in front of section titles
export const Bar = () => (
  <span
    aria-hidden="true"
    style={{
      width: '4px',
      height: '.95em',
      borderRadius: '2px',
      background: '#FF6B3F',
      boxShadow: '0 0 14px 1px rgba(255,107,63,.75)',
      flexShrink: '0',
    }}
  />
);
