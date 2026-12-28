import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ClockTimeField } from './ClockTimeField';

function pick(name: string, option: string) {
  fireEvent.click(screen.getByRole('combobox', { name }));
  fireEvent.click(screen.getByRole('option', { name: option }));
}

describe('ClockTimeField', () => {
  it('shows a 24 hour value as a 12 hour time with AM or PM', () => {
    render(<ClockTimeField label="Start time" value="21:30" onChange={() => undefined} />);
    expect(screen.getByRole('combobox', { name: 'Start time hour' })).toHaveTextContent('9');
    expect(screen.getByRole('combobox', { name: 'Start time minute' })).toHaveTextContent('30');
    expect(screen.getByRole('button', { name: 'PM' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'AM' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reads stored 12 hour text such as "9:00 PM"', () => {
    render(<ClockTimeField label="Start time" value="9:00 PM" onChange={() => undefined} />);
    expect(screen.getByRole('combobox', { name: 'Start time hour' })).toHaveTextContent('9');
    expect(screen.getByRole('button', { name: 'PM' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches between AM and PM and emits 24 hour time', () => {
    const onChange = vi.fn();
    render(<ClockTimeField label="Start time" value="09:00" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'PM' }));
    expect(onChange).toHaveBeenLastCalledWith('21:00');
  });

  it('maps 12 AM to 00 and 12 PM to 12', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ClockTimeField label="End time" value="01:15" onChange={onChange} />,
    );
    pick('End time hour', '12');
    expect(onChange).toHaveBeenLastCalledWith('00:15');
    rerender(<ClockTimeField label="End time" value="13:15" onChange={onChange} />);
    pick('End time hour', '12');
    expect(onChange).toHaveBeenLastCalledWith('12:15');
  });

  it('defaults a new time to PM and lets an optional time be cleared', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ClockTimeField label="End time" value="" optional onChange={onChange} />,
    );
    expect(screen.getByRole('button', { name: 'AM' })).toBeDisabled();
    pick('End time hour', '1');
    expect(onChange).toHaveBeenLastCalledWith('13:00');
    rerender(<ClockTimeField label="End time" value="01:00" optional onChange={onChange} />);
    pick('End time hour', 'None');
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('keeps an off-step minute that was saved earlier', () => {
    render(<ClockTimeField label="Start time" value="20:07" onChange={() => undefined} />);
    expect(screen.getByRole('combobox', { name: 'Start time minute' })).toHaveTextContent('07');
  });
});
