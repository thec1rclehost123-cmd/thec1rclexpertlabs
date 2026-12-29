'use client';

import ui from '@/components/ui/ui.module.css';

export function TryAgainButton() {
  return (
    <button
      type="button"
      className={ui['pill']}
      onClick={() => {
        window.location.reload();
      }}
    >
      Try again
    </button>
  );
}
