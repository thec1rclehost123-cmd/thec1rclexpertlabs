'use client';

import { useEffect, useState } from 'react';

/**
 * Solid strip behind the fixed navbar once the page is scrolled, so headings
 * pass under the header instead of showing through the logo. Hidden at the top
 * of the page to keep the hero artwork visible.
 */
export function NavbarBackdrop() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 8);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="navbar-backdrop"
      data-scrolled={scrolled}
      className={`absolute inset-0 -bottom-4 z-[-2] border-b border-white/10 bg-black transition-opacity duration-200 motion-reduce:transition-none ${scrolled ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
