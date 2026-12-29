import type { ImageSource } from 'expo-image';

/* eslint-disable @typescript-eslint/no-require-imports -- Metro finds pictures through require. */
const PICTURES: Record<string, { source: number; ratio: number }> = {
  'img/artist-1.jpg': { source: require('@assets/img/artist-1.jpg') as number, ratio: 1.0 },
  'img/artist-2.jpg': { source: require('@assets/img/artist-2.jpg') as number, ratio: 1.0 },
  'img/artist-3.jpg': { source: require('@assets/img/artist-3.jpg') as number, ratio: 1.0 },
  'img/crowd.jpg': { source: require('@assets/img/crowd.jpg') as number, ratio: 1.1842 },
  'img/map-night.webp': { source: require('@assets/img/map-night.webp') as number, ratio: 1.2157 },
  'img/map-small.jpg': { source: require('@assets/img/map-small.jpg') as number, ratio: 1.2157 },
  'img/person-aayush.jpg': {
    source: require('@assets/img/person-aayush.jpg') as number,
    ratio: 1.0,
  },
  'img/person-arya-large.jpg': {
    source: require('@assets/img/person-arya-large.jpg') as number,
    ratio: 0.839,
  },
  'img/person-arya.jpg': { source: require('@assets/img/person-arya.jpg') as number, ratio: 1.0 },
  'img/person-dev.jpg': { source: require('@assets/img/person-dev.jpg') as number, ratio: 1.0 },
  'img/person-isha.jpg': { source: require('@assets/img/person-isha.jpg') as number, ratio: 1.0 },
  'img/person-kabir.jpg': { source: require('@assets/img/person-kabir.jpg') as number, ratio: 1.0 },
  'img/person-meher.jpg': { source: require('@assets/img/person-meher.jpg') as number, ratio: 1.0 },
  'img/person-neil.jpg': { source: require('@assets/img/person-neil.jpg') as number, ratio: 1.0 },
  'img/person-riya.jpg': { source: require('@assets/img/person-riya.jpg') as number, ratio: 1.0 },
  'img/person-tara.jpg': { source: require('@assets/img/person-tara.jpg') as number, ratio: 1.0 },
  'img/poster-after-hours.jpg': {
    source: require('@assets/img/poster-after-hours.jpg') as number,
    ratio: 0.6657,
  },
  'img/poster-aqua-sundays-square.jpg': {
    source: require('@assets/img/poster-aqua-sundays-square.jpg') as number,
    ratio: 1.0,
  },
  'img/poster-aqua-sundays-wide.jpg': {
    source: require('@assets/img/poster-aqua-sundays-wide.jpg') as number,
    ratio: 1.196,
  },
  'img/poster-aqua-sundays.jpg': {
    source: require('@assets/img/poster-aqua-sundays.jpg') as number,
    ratio: 0.75,
  },
  'img/poster-blue-hour.jpg': {
    source: require('@assets/img/poster-blue-hour.jpg') as number,
    ratio: 0.5604,
  },
  'img/poster-disco-inferno.jpg': {
    source: require('@assets/img/poster-disco-inferno.jpg') as number,
    ratio: 0.75,
  },
  'img/poster-eclipse.jpg': {
    source: require('@assets/img/poster-eclipse.jpg') as number,
    ratio: 0.7526,
  },
  'img/poster-gold-rush.jpg': {
    source: require('@assets/img/poster-gold-rush.jpg') as number,
    ratio: 1.0,
  },
  'img/poster-house-of-afro-square.jpg': {
    source: require('@assets/img/poster-house-of-afro-square.jpg') as number,
    ratio: 1.0,
  },
  'img/poster-house-of-afro-wide.jpg': {
    source: require('@assets/img/poster-house-of-afro-wide.jpg') as number,
    ratio: 1.1441,
  },
  'img/poster-house-of-afro.jpg': {
    source: require('@assets/img/poster-house-of-afro.jpg') as number,
    ratio: 0.75,
  },
  'img/poster-laser-church.jpg': {
    source: require('@assets/img/poster-laser-church.jpg') as number,
    ratio: 0.7495,
  },
  'img/poster-midnight-club-wide.jpg': {
    source: require('@assets/img/poster-midnight-club-wide.jpg') as number,
    ratio: 1.1538,
  },
  'img/poster-midnight-club.jpg': {
    source: require('@assets/img/poster-midnight-club.jpg') as number,
    ratio: 0.75,
  },
  'img/poster-neon-district.jpg': {
    source: require('@assets/img/poster-neon-district.jpg') as number,
    ratio: 0.7611,
  },
  'img/poster-night-school.jpg': {
    source: require('@assets/img/poster-night-school.jpg') as number,
    ratio: 0.7948,
  },
  'img/poster-no-signal.jpg': {
    source: require('@assets/img/poster-no-signal.jpg') as number,
    ratio: 0.8359,
  },
  'img/poster-red-lamp.jpg': {
    source: require('@assets/img/poster-red-lamp.jpg') as number,
    ratio: 0.5926,
  },
  'img/poster-red-room.jpg': {
    source: require('@assets/img/poster-red-room.jpg') as number,
    ratio: 0.8372,
  },
  'img/qr-1.svg': { source: require('@assets/img/qr-1.svg') as number, ratio: 1 },
  'img/qr-2.svg': { source: require('@assets/img/qr-2.svg') as number, ratio: 1 },
  'img/vinyl.png': { source: require('@assets/img/vinyl.png') as number, ratio: 1.0 },
};
/* eslint-enable @typescript-eslint/no-require-imports */

/** Sample pictures by name. Real ones arrive as web addresses, which pass straight through. */
export const pictureOf = (src: string): { source: number | ImageSource; ratio?: number } =>
  PICTURES[src] ?? { source: { uri: src } };
