import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TicketTierEditor } from './EventEditorParts';

import type { EventEditorTicketTier } from '@/data/partner-data-source';

vi.mock('next/image', () => ({ default: () => <span /> }));
HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute('open', '');
};
function Editor() {
  const [tiers, setTiers] = useState<readonly EventEditorTicketTier[]>([]);
  return (
    <>
      <TicketTierEditor tiers={tiers} onChange={setTiers} />
      <output aria-label="Tier configuration">{JSON.stringify(tiers)}</output>
    </>
  );
}
describe('Ticket entry mode', () => {
  it('asks for a mode before showing tiers', () => {
    render(<Editor />);
    expect(screen.getByRole('radio', { name: 'RSVP' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Sell tickets' })).not.toBeChecked();
    expect(screen.queryByRole('button', { name: '+ Add ticket tier' })).not.toBeInTheDocument();
  });
  it('creates a free RSVP tier with one ticket per order', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'RSVP' }));
    await user.click(screen.getByRole('button', { name: 'Edit Free RSVP' }));
    expect(screen.getByLabelText('Free RSVP maximum per order')).toHaveValue(1);
    expect(screen.getByLabelText('Free RSVP maximum per order')).toHaveAttribute('readonly');
    expect(screen.queryByLabelText('Free RSVP price')).not.toBeInTheDocument();
    expect(
      (
        JSON.parse(
          screen.getByLabelText('Tier configuration').textContent,
        ) as EventEditorTicketTier[]
      )[0],
    ).toMatchObject({ accessType: 'RSVP', price: 0, maxPerOrder: 1, commissionEligible: false });
  });
  it('keeps paid configuration when toggling modes', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    const price = screen.getByLabelText('General Entry price');
    await user.clear(price);
    await user.type(price, '500');
    expect(screen.getByLabelText('General Entry maximum per order')).toHaveValue(10);
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    await user.click(screen.getByRole('radio', { name: 'RSVP' }));
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.click(screen.getByRole('button', { name: 'Edit General Entry' }));
    expect(screen.getByLabelText('General Entry price')).toHaveValue(500);
  });
  it('creates a couple preset and saves its description without losing guest semantics', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    expect(screen.queryByRole('button', { name: '+ Couple' })).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Ticket template'));
    await user.click(screen.getByRole('option', { name: 'Couple' }));
    expect(screen.getByRole('dialog', { name: 'Edit ticket' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Ticket description'), 'Entry for two');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    // A paid tier cannot be saved without a price: the error shows inside the dialog.
    expect(screen.getByRole('dialog', { name: 'Edit ticket' })).toHaveTextContent(
      'Set a valid price for Couple.',
    );
    const couplePrice = screen.getByLabelText('Couple price');
    await user.clear(couplePrice);
    await user.type(couplePrice, '1000');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const tiers = JSON.parse(
      screen.getByLabelText('Tier configuration').textContent,
    ) as EventEditorTicketTier[];
    expect(tiers[0]).toMatchObject({
      name: 'Couple',
      guestCount: 2,
      audienceType: 'COUPLE',
      admissionMode: 'bundle',
      benefits: ['Entry for two'],
    });
  });
  it('keeps an invalid ticket in the dialog instead of saving it to the list', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.type(screen.getByLabelText('General Entry price'), '500');
    await user.clear(screen.getByLabelText('General Entry capacity'));
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit ticket' });
    expect(dialog).toHaveTextContent('Set a valid quantity for General Entry.');
    expect(screen.getByLabelText('Tier configuration')).toHaveTextContent('[]');
    await user.type(screen.getByLabelText('General Entry capacity'), '40');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/· 40 tickets/)).toBeInTheDocument();
  });
  it('cancels edits and preserves the saved price', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.type(screen.getByLabelText('General Entry price'), '500');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    await user.click(screen.getByRole('button', { name: 'Edit General Entry' }));
    await user.clear(screen.getByLabelText('General Entry price'));
    await user.type(screen.getByLabelText('General Entry price'), '900');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Edit General Entry' }));
    expect(screen.getByLabelText('General Entry price')).toHaveValue(500);
  });
  it('opens the first paid tier in the editor instead of listing an unpriced duplicate', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    expect(screen.getByRole('dialog', { name: 'Edit ticket' })).toBeInTheDocument();
    expect(screen.getByLabelText('Tier configuration')).toHaveTextContent('[]');
    await user.type(screen.getByLabelText('General Entry price'), '500');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(screen.getAllByRole('button', { name: 'Edit General Entry' })).toHaveLength(1);
  });
  it('removes a tier directly from its row', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.type(screen.getByLabelText('General Entry price'), '500');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    await user.click(screen.getByRole('button', { name: 'Remove General Entry' }));
    expect(screen.queryByRole('button', { name: 'Edit General Entry' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Tier configuration')).toHaveTextContent('[]');
  });
  it('applies free female semantics from the template dropdown', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.click(screen.getByLabelText('Ticket template'));
    await user.click(screen.getByRole('option', { name: 'Free Female' }));
    expect(screen.getByLabelText('Free Female maximum per order')).toHaveValue(1);
    expect(screen.queryByLabelText('Free Female price')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    const tiers = JSON.parse(
      screen.getByLabelText('Tier configuration').textContent,
    ) as EventEditorTicketTier[];
    expect(tiers[0]).toMatchObject({
      name: 'Free Female',
      audienceType: 'FEMALE',
      accessType: 'RSVP',
      price: 0,
      maxPerOrder: 1,
    });
  });
  it('rejects a repeated tier name and leaves the next tier unnamed', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    await user.click(screen.getByRole('radio', { name: 'Sell tickets' }));
    await user.type(screen.getByLabelText('General Entry price'), '500');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));

    await user.click(screen.getByRole('button', { name: '+ Add ticket tier' }));
    const name = screen.getByPlaceholderText('Type or select name');
    expect(name).toHaveValue('');
    await user.type(name, ' general  entry ');
    await user.type(screen.getByLabelText(/price$/), '700');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('dialog', { name: 'Edit ticket' })).toHaveTextContent('already exists');

    await user.clear(name);
    await user.type(name, 'Late Entry');
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // Saving a tier again under its own name is not a duplicate.
    await user.click(screen.getByRole('button', { name: 'Edit General Entry' }));
    await user.click(screen.getByRole('button', { name: 'Save ticket' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
