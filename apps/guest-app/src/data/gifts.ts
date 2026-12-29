import { demo } from './demo';

/** The pass Kabir sent in the sample data. */
const LASER = {
  id: 'laser',
  name: 'Laser Church',
  img: 'img/poster-laser-church.jpg',
  alt: 'Green lasers over a packed room',
  col: '#06341A',
  date: 'Fri, 18 Dec',
  long: 'Friday, 18 December',
  time: '10 PM',
  venue: 'Bunker X',
  area: 'Hadapsar',
  km: '6.3',
  vh: '',
  price: 799,
  host: 'THE C1RCLE',
  ttl: 'Laser\nChurch',
  tf: "font-family:'Jacquard 24';font-size:128px;color:#C9FFD3;line-height:.74;text-shadow:0 0 28px #00C94B",
  dress: 'Dark colours. Sneakers are fine.',
  refund: 'Ticket price back until Thursday, 10 PM.',
  about:
    'Sunday service, on a Friday.\n\nGreen lasers, a wall of smoke and four hours of hard techno in the old Bunker X hall. The lights stay low and the system stays loud.',
};

/** POST /passes/claim. Puts the pass in Tickets, once. */
export const claimKabirs = (): void => {
  if (demo.get('claimed:laser')) return;
  demo.set('claimed:laser', true);
  demo.book({
    ev: LASER,
    order: {
      ev: LASER,
      passes: ['General entry'],
      lines: [{ n: 'Sent by Kabir', p: 'Free' }],
      total: 'Free',
    },
  });
};
