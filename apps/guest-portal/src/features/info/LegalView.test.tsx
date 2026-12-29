import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LEGAL, type LegalKey } from './legal-text';
import { LegalView } from './LegalView';

describe('LegalView', () => {
  it('gives the refund rule and never promises a refund', () => {
    const { container } = render(<LegalView document="refunds" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Refunds' })).toBeInTheDocument();
    expect(
      screen.getByText('You get the ticket price back. The booking fee is kept.'),
    ).toBeInTheDocument();
    expect(screen.getByText('You get everything back, booking fee included.')).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/guarantee|instant/i);
    expect(screen.getByRole('link', { name: 'Fees' })).toHaveAttribute('href', '#refunds-3');
    expect(screen.getByRole('link', { name: 'Refunds' })).toHaveAttribute('aria-current', 'page');
  });

  it.each(['privacy', 'terms'] as const)('says %s is still being written', (document) => {
    render(<LegalView document={document} />);
    expect(screen.getByText('We’re still writing this page')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'On this page' })).not.toBeInTheDocument();
  });

  it('never shows a placeholder to guests', () => {
    for (const key of Object.keys(LEGAL) as LegalKey[]) {
      const { container, unmount } = render(<LegalView document={key} />);
      expect(container.textContent).not.toMatch(/[[\]]/);
      unmount();
    }
  });
});
