import { InfoPage } from '@/components/content/InfoPage';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'Privacy information for THE C1RCLE.',
    indexable: false,
  });
}

export default function PrivacyPage() {
  return (
    <InfoPage
      tagline="THE C1RCLE Privacy & Data Policy"
      title="PRIVACY POLICY"
      intro="This policy explains what information THE C1RCLE collects when you use the guest app and website, why we collect it and the choices you have."
      notice="Draft pending legal review. This text describes how the product works today and is not yet the final, binding policy."
      sections={[
        {
          heading: 'Information we collect',
          body: [
            'Account details you give us: your name, email address, password (stored only as a secure hash) and, where requested, your phone number.',
            'Booking details: the events you book, ticket types, quantities, guest names you add and order history. Payments are processed by our payment provider; we do not store full card numbers.',
            'Usage information: pages you visit and actions you take in the app, used to keep the service secure and to improve it.',
          ],
        },
        {
          heading: 'How we use it',
          body: [
            'To create and secure your account, issue and transfer tickets, let hosts check you in at the door, send booking confirmations and verification codes, and provide support.',
            'Hosts of the events you book receive the details needed to admit you, such as your name and ticket.',
          ],
        },
        {
          heading: 'Cookies',
          body: [
            'We use a strictly necessary session cookie to keep you signed in and a security cookie that protects your account from cross-site requests. These cannot be turned off without signing out.',
          ],
        },
        {
          heading: 'Your choices',
          body: [
            'You can update your profile at any time and ask us to export or delete your account data through the Help page.',
            'Marketing emails, such as our newsletter, are optional and every one includes an unsubscribe link.',
          ],
        },
        {
          heading: 'Contact',
          body: ['For privacy questions or requests, contact us through the Help page.'],
        },
      ]}
    />
  );
}
