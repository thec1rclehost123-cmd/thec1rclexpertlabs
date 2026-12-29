export type LegalKey = 'privacy' | 'terms' | 'refunds';

export interface LegalDocument {
  readonly title: string;
  /** Shown as "Last updated", for example "4 January 2027". Null until the wording is signed off. */
  readonly updated: string | null;
  readonly sections: readonly { readonly title: string; readonly text: readonly string[] }[];
}

const waiting = (title: string) => ({ title, text: [] });

/**
 * Privacy and terms wait for wording written or checked by a lawyer. Put each paragraph in `text`:
 * the page shows the full policy as soon as every section has some.
 * Refunds follows the owner's rule and still needs legal sign-off.
 */
export const LEGAL: Readonly<Record<LegalKey, LegalDocument>> = {
  privacy: {
    title: 'Privacy',
    updated: null,
    sections: [
      waiting('What we collect'),
      waiting('Why we use it'),
      waiting('Who we share it with'),
      waiting('Contacts and location'),
      waiting('How long we keep it'),
      waiting('Your choices and rights'),
      waiting('Contact us'),
    ],
  },
  terms: {
    title: 'Terms',
    updated: null,
    sections: [
      waiting('Who can use THE C1RCLE'),
      waiting('Your account'),
      waiting('Buying and using tickets'),
      waiting('Guestlists and tables'),
      waiting('What hosts are responsible for'),
      waiting('When we can close an account'),
      waiting('Contact us'),
    ],
  },
  refunds: {
    title: 'Refunds',
    updated: null,
    sections: [
      {
        title: 'If you ask for a refund',
        text: [
          'Open your ticket in Tickets and ask for a refund there. Our team checks every request and replies in Help.',
          'Each night has its own refund rule. You’ll find it on the event page and again before you pay. Some nights take requests only until a set time, and some have no refunds.',
          'If we approve your request, you get the ticket price back. The booking fee is kept.',
        ],
      },
      {
        title: 'If the host cancels or moves the date',
        text: [
          'If the host cancels, you get everything back, booking fee included.',
          'If the date moves and you can’t come, you can ask for a refund in Tickets. Our team checks that request too.',
        ],
      },
      {
        title: 'Fees',
        text: [
          'The booking fee is kept when you ask for a refund and we approve it. If the host cancels, you get the fee back too.',
        ],
      },
      {
        title: 'How refunds are paid',
        text: ['The money goes back to the way you paid.'],
      },
      {
        title: 'How long it takes',
        text: [
          'That depends on your bank. If your refund was approved and hasn’t arrived, write to us in Help.',
        ],
      },
    ],
  },
};
