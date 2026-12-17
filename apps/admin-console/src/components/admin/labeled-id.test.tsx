import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LabeledId } from '@/components/admin/labeled-id';

const LONG_ID = 'onboarding_4f9c2a7e1b3d5c8e';

describe('LabeledId', () => {
  it('shows what the value is and the full value, never cut', () => {
    render(<LabeledId label="Host ID" value={LONG_ID} />);

    expect(screen.getByText('Host ID:')).toBeInTheDocument();
    expect(screen.getByText(LONG_ID)).toBeInTheDocument();
    expect(screen.queryByText(/…/)).not.toBeInTheDocument();
  });

  it('copies the full value', async () => {
    const user = userEvent.setup();
    render(<LabeledId label="Host ID" value={LONG_ID} />);

    await user.click(screen.getByRole('button', { name: 'Copy Host ID' }));

    expect(await navigator.clipboard.readText()).toBe(LONG_ID);
    expect(await screen.findByRole('button', { name: 'Host ID copied' })).toBeInTheDocument();
  });

  it('can hide the copy button', () => {
    render(<LabeledId label="Handle" value="test-host" copyable={false} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
