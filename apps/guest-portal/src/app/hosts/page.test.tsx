import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import HostsPage from './page';

vi.mock('@/lib/catalog/catalog-data', async () => {
  const { hostDirectoryFixtures, venueDirectoryFixtures } =
    await import('@/features/directory/fixtures/directory.fixture');
  return {
    getCatalogDirectory: () =>
      Promise.resolve({ hosts: hostDirectoryFixtures, venues: venueDirectoryFixtures }),
  };
});

vi.mock('next/image', () => ({
  default: ({ alt, fill: _fill, ...props }: React.ComponentProps<'img'> & { fill?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

describe('HostsPage', () => {
  it('renders host and venue discovery with real profile destinations', async () => {
    render(await HostsPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'DISCOVER HOSTS & VENUES' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Venues' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search hosts and venues' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Skyline Social/i })).toHaveAttribute(
      'href',
      '/venue/skyline-social',
    );

    fireEvent.click(screen.getByRole('button', { name: 'HOSTS' }));

    expect(screen.getByRole('link', { name: /High Spirits Collective/i })).toHaveAttribute(
      'href',
      '/host/high-spirits-collective',
    );
    expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
  });

  it('filters venues and hosts by city and shows an empty state', async () => {
    render(await HostsPage());

    expect(screen.getByText('6 results')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pune' }));
    expect(screen.getByText('2 results')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Skyline Social/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /The Glass House/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'HOSTS' }));
    expect(screen.getByRole('button', { name: 'HOSTS' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: /High Spirits Collective/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Underground Studio/i })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search hosts and venues' }), {
      target: { value: 'zzqqxx' },
    });
    expect(screen.getByText('No results')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('3 results')).toBeInTheDocument();
  });
});
