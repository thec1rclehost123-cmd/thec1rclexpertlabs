import { InfoPage } from '@/components/content/InfoPage';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/terms',
    title: 'Terms of Service',
    description: 'Terms information for THE C1RCLE.',
    indexable: false,
  });
}

export default function TermsPage() {
  return (
    <InfoPage
      tagline="THE C1RCLE Terms & Conditions"
      title="TERMS OF SERVICE"
      intro="These terms cover your use of THE C1RCLE guest app and website, including browsing events and booking tickets."
      notice="Draft pending legal review. This text describes how the product works today and is not yet the final, binding agreement."
      sections={[
        {
          heading: 'Your account',
          body: [
            'You must give accurate details when you sign up and keep your password secret. You are responsible for activity on your account.',
            'Many events are 18+ or 21+. Hosts may ask for a valid government ID at the door and can refuse entry if you do not meet the age rule.',
          ],
        },
        {
          heading: 'Tickets and entry',
          body: [
            'A ticket gives entry to the event it was issued for, subject to the host’s door policy. Hosts are responsible for running their events.',
            'Tickets may only be transferred through THE C1RCLE app. Tickets resold elsewhere may be cancelled.',
          ],
        },
        {
          heading: 'Payments, cancellations and refunds',
          body: [
            'Prices are shown in Indian Rupees and include the fees shown at checkout. If an event is cancelled, you will be refunded according to the host’s refund policy shown on the event page.',
          ],
        },
        {
          heading: 'Acceptable use',
          body: [
            'Do not misuse the service: no fake accounts, automated booking, scraping, or attempts to break security features.',
          ],
        },
        {
          heading: 'Changes and contact',
          body: [
            'We may update these terms; we will tell you about important changes. Questions can be sent through the Help page.',
          ],
        },
      ]}
    />
  );
}
