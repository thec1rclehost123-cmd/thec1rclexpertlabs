import { fireEvent, screen, within } from '@testing-library/react';

/** The `HH:MM` value a ClockTimeField shows, or '' when it is empty. */
export function clockValue(label: string): string {
  const hour = screen.getByRole('combobox', { name: `${label} hour` });
  return hour.closest('[data-value]')?.getAttribute('data-value') ?? '';
}

function pick(name: string, option: string) {
  fireEvent.click(screen.getByRole('combobox', { name }));
  fireEvent.click(screen.getByRole('option', { name: option }));
}

export function clickMeridiem(label: string, meridiem: 'AM' | 'PM') {
  const group = screen.getByRole('group', { name: `${label} AM or PM` });
  fireEvent.click(within(group).getByRole('button', { name: meridiem }));
}

/**
 * Sets a ClockTimeField to `HH:MM` the way a user would: hour, then minute, then
 * AM/PM. Each step reads the field's current value, so the field must be
 * controlled by state that re-renders (not a bare mock).
 */
export function setClockTime(label: string, value: string) {
  const [hoursText = '0', minutesText = '0'] = value.split(':');
  const hours = Number(hoursText);
  pick(`${label} hour`, String(hours % 12 || 12));
  if (!clockValue(label).endsWith(`:${minutesText}`)) pick(`${label} minute`, minutesText);
  if (clockValue(label) !== value) clickMeridiem(label, hours < 12 ? 'AM' : 'PM');
}
