import { OfflineNotice } from '@/features/info/OfflineNotice';

import { Footer } from './layout/Footer';
import { MobileBottomNav } from './layout/MobileBottomNav';
import { Navbar } from './layout/Navbar';
import { RitualBackground } from './layout/RitualBackground';
import { RouteFooter } from './layout/RouteFooter';
import { SiteChrome } from './layout/SiteChrome';

import type { ReactNode } from 'react';

export function AppShell({ children }: { readonly children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between bg-black text-white selection:bg-[#FF4400]/30 selection:text-white">
      <SiteChrome>
        <RitualBackground />
        <Navbar />
        <MobileBottomNav />
        <OfflineNotice />
      </SiteChrome>
      <main id="main" tabIndex={-1} className="relative w-full flex-1">
        {children}
      </main>
      <SiteChrome>
        <RouteFooter>
          <Footer />
        </RouteFooter>
      </SiteChrome>
    </div>
  );
}
