import { Bagel_Fat_One, Sedgwick_Ave_Display, Syncopate, Yatra_One } from 'next/font/google';

const bollywood = Yatra_One({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--scene-font-bollywood',
  preload: false,
});
const techno = Syncopate({
  subsets: ['latin'],
  weight: '700',
  display: 'swap',
  variable: '--scene-font-techno',
  preload: false,
});
const hiphop = Sedgwick_Ave_Display({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--scene-font-hiphop',
  preload: false,
});
const afro = Bagel_Fat_One({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--scene-font-afro',
  preload: false,
});

export const sceneFontVariables = [
  bollywood.variable,
  techno.variable,
  hiphop.variable,
  afro.variable,
].join(' ');
