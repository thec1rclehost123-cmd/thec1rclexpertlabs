export interface HelpArticle {
  readonly id: string;
  readonly title: string;
  readonly steps: readonly string[];
  readonly link?: { readonly label: string; readonly href: string };
}

export interface HelpGroup {
  readonly title: string;
  readonly articles: readonly HelpArticle[];
}

const openTickets = { label: 'Open Tickets', href: '/tickets' };

export const HELP_GROUPS: readonly HelpGroup[] = [
  {
    title: 'Tickets and the door',
    articles: [
      {
        id: 'qr',
        title: 'Getting in with your QR code',
        steps: [
          'Open Tickets and pick your night.',
          'Show the QR code. If you have more than one pass, each has its own code.',
          'Turn your screen brightness up and hold it flat for the scanner.',
        ],
        link: openTickets,
      },
      {
        id: 'noscan',
        title: 'My QR code won’t scan',
        steps: [
          'Turn the brightness all the way up and wipe the screen.',
          'Check it’s the pass for tonight and for the right person.',
          'Still stuck? Show the door your booking number.',
        ],
      },
      {
        id: 'id',
        title: 'What ID do I need?',
        steps: [
          'A photo ID with your date of birth.',
          'The name on the pass has to match it, so send each friend their own pass.',
          'Each host sets the age limit. It’s on the event page.',
        ],
      },
    ],
  },
  {
    title: 'Payments and refunds',
    articles: [
      {
        id: 'paid',
        title: 'Money left my account but I have no ticket',
        steps: [
          'Look in Tickets first. A ticket can take a minute to arrive.',
          'If the payment failed, your bank sends the money back. Your bank can tell you when.',
          'Still missing? Write to us and tell us which night.',
        ],
        link: openTickets,
      },
      {
        id: 'refund',
        title: 'How refunds work',
        steps: [
          'Open your ticket and ask for a refund. Our team checks it and replies here.',
          'If it’s approved, you get the ticket price back. The booking fee is kept.',
          'If the host cancels, you get everything back, booking fee included.',
          'The money returns to the way you paid.',
        ],
        link: { label: 'Read the refund policy', href: '/refunds' },
      },
    ],
  },
  {
    title: 'Sending passes',
    articles: [
      {
        id: 'send',
        title: 'Send a pass to a friend',
        steps: [
          'Open the night in Tickets and choose the pass to send.',
          'Enter your friend’s email. We send them the link.',
          'Once they claim it, the pass and its QR code are theirs.',
        ],
        link: openTickets,
      },
      {
        id: 'back',
        title: 'Take back a pass you sent',
        steps: [
          'You can take it back until your friend claims it.',
          'After that, ask them to send it back to you.',
        ],
      },
    ],
  },
  {
    title: 'Your account',
    articles: [
      {
        id: 'phone',
        title: 'Change your phone number or email',
        steps: [
          'You can see both in Settings, under Account and security.',
          'You can’t change them there yet. Write to us and tell us what needs to change.',
        ],
        link: { label: 'Open Settings', href: '/profile?view=settings&section=account' },
      },
    ],
  },
];

/** The groups with only the articles that match what was typed. */
export function searchHelp(text: string): readonly HelpGroup[] {
  const words = text.trim().toLowerCase();
  if (words === '') return HELP_GROUPS;
  return HELP_GROUPS.map((group) => ({
    ...group,
    articles: group.articles.filter((article) =>
      [group.title, article.title, ...article.steps].join(' ').toLowerCase().includes(words),
    ),
  })).filter((group) => group.articles.length > 0);
}
