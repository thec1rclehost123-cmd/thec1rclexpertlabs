import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Outside a running app Next has no URL to read. Tests that care about the
// router mock this module themselves, which takes precedence.
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

afterEach(() => {
  cleanup();
});
