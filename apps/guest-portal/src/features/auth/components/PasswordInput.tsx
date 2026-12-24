'use client';

import { useState, type ComponentProps } from 'react';

import { HiddenIcon, VisibleIcon } from '@c1rcle/icons';

import { authInputClass } from './AuthShell';

/** Password field with a show/hide control. Always starts hidden. */
export function PasswordInput(props: Omit<ComponentProps<'input'>, 'type' | 'className'>) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? HiddenIcon : VisibleIcon;

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        // Edge draws its own reveal button, which would sit beside ours.
        className={`${authInputClass} pr-14 [&::-ms-reveal]:hidden`}
      />
      <button
        type="button"
        aria-label={visible ? 'Hide password' : 'Show password'}
        onClick={() => {
          setVisible((current) => !current);
        }}
        className="absolute inset-y-0 right-1.5 my-auto flex size-11 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        <ToggleIcon aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
