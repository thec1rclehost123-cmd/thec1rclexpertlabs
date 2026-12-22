import { InfoPage } from '@/components/content/InfoPage';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/about',
    title: 'About',
    description: 'About THE C1RCLE — Discover Life Offline.',
    indexable: false,
  });
}

export default function AboutPage() {
  return (
    <InfoPage
      tagline="Discover Life Offline"
      title="ABOUT THE C1RCLE"
      intro="THE C1RCLE helps you discover life offline: the right nights, the right rooms and the people who make a city move after dark."
      sections={[
        {
          heading: 'What we do',
          body: [
            'We bring events, venues and hosts into one place. Browse what is happening in your city, book entry in a few taps and keep every ticket on your phone.',
            'For hosts and venues, THE C1RCLE runs guestlists, ticketing and door check-in, so moving people from online hype to real doors takes less effort.',
          ],
        },
        {
          heading: 'For guests',
          body: [
            'Find nightlife, live music, art and community events in Mumbai, Pune, Bengaluru and more. Follow the hosts you love, see who is going and get your passes without the queue.',
          ],
        },
        {
          heading: 'For hosts and venues',
          body: [
            'Publish events, sell tickets, manage guestlists and track promoters from one dashboard. At the door, staff scan tickets with the C1RCLE scanner app.',
          ],
        },
        {
          heading: 'Get in touch',
          body: ['Questions, partnerships or feedback? Reach us through the Help page.'],
        },
      ]}
    />
  );
}
