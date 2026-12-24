'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import { DesktopNavLinks } from './DesktopNavLinks';
import { NavbarActions } from './NavbarActions';

export function Navbar() {
  const pathname = usePathname();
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

  if (pathname.startsWith('/checkout/')) return null;
  const isHome = pathname === '/';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:px-8 lg:px-12">
      {/* A separate layer: a filter on the header itself would trap the fixed mobile menu. */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 -z-10 h-[4.75rem] bg-[#050505] transition-opacity duration-200 motion-reduce:transition-none ${scrolled ? 'opacity-100' : 'opacity-0'}`}
      />
      <nav
        aria-label="Primary navigation"
        className={`w-full items-center gap-4 sm:gap-8 ${
          isHome
            ? 'mx-auto grid max-w-[1000px] grid-cols-[1fr_auto_1fr]'
            : 'mx-auto flex max-w-[1600px] justify-between'
        }`}
      >
        <Link
          href="/"
          className={`pointer-events-auto group flex shrink-0 items-center gap-3 ${isHome ? 'justify-self-start lg:mr-8 lg:justify-self-end' : ''}`}
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FF4400]/40 bg-black shadow-md transition-transform duration-500 group-hover:rotate-180 motion-reduce:transition-none sm:h-11 sm:w-11">
            <Image
              src="/c1rcle-logo.webp"
              alt=""
              fill
              sizes="44px"
              className="object-cover"
              preload
            />
          </div>
          <span className="font-heading text-lg font-black uppercase tracking-tighter text-white transition-colors group-hover:text-white/90 sm:text-xl">
            THE C1RCLE
          </span>
        </Link>

        <div
          className={`pointer-events-auto ${isHome ? 'justify-self-center' : 'ml-auto flex items-center gap-3'}`}
        >
          <DesktopNavLinks />
        </div>

        <div
          className={
            isHome ? 'justify-self-end lg:ml-8 lg:justify-self-start' : 'pointer-events-auto'
          }
        >
          <NavbarActions isHome={isHome} />
        </div>
      </nav>
    </header>
  );
}
