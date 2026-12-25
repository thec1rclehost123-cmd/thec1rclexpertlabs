'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';

import { useDashboardAuth } from '@/components/providers/DashboardAuthProvider';
import { isTabVisibleForAccess, visibleStudioNavigation } from '@/lib/access/studio-tab-access';
import { getStudioConfig, type StudioRole } from '@/studios/studio-config';

import { MobileNavigation } from './MobileNavigation';
import styles from './partner-v3.module.css';
import { PartnerSidebar } from './PartnerSidebar';
import { PartnerTopbar } from './PartnerTopbar';

type PartnerNavigationLayout = 'side' | 'top';

const NAVIGATION_LAYOUT_STORAGE_KEY = 'c1rcle.partner.navigation-layout';
const NAVIGATION_LAYOUT_CHANGE_EVENT = 'partner-navigation-layout-change';

const subscribeToHydration = (_onStoreChange: () => void) => () => undefined;
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

const getStoredNavigationLayout = (): PartnerNavigationLayout => {
  const savedLayout = window.localStorage.getItem(NAVIGATION_LAYOUT_STORAGE_KEY);
  return savedLayout === 'top' ? 'top' : 'side';
};

const subscribeToNavigationLayout = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(NAVIGATION_LAYOUT_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(NAVIGATION_LAYOUT_CHANGE_EVENT, onStoreChange);
  };
};

const getServerNavigationLayout = (): PartnerNavigationLayout => 'side';

export function PartnerShell({
  studio,
  children,
}: {
  readonly studio: StudioRole;
  readonly children: ReactNode;
}) {
  const config = getStudioConfig(studio);
  const pathname = usePathname();
  const fullPageEventEditor = /\/events\/create\/?$/.test(pathname);
  const eventWorkspace = !fullPageEventEditor && /\/events\/[^/]+(?:\/|$)/.test(pathname);
  const router = useRouter();
  const auth = useDashboardAuth();
  const clientMounted = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigationLayout = useSyncExternalStore(
    subscribeToNavigationLayout,
    getStoredNavigationLayout,
    getServerNavigationLayout,
  );
  // The session store is populated from an HTTP-only cookie on the client,
  // while server renders use the generic identity. Keep the first client
  // render deterministic, then reveal the authenticated display name.
  const userName = clientMounted ? (auth.profile?.displayName ?? 'Partner') : 'Partner';
  // Role-limited navigation: tabs the backend's per-role matrix withholds
  // never render. Fail-open while access is still loading (a null map shows
  // every tab until the access read lands).
  const visibleConfig = visibleStudioNavigation(config, auth.tabVisibility);
  const appClass = styles['app'] ?? '';
  const activeLabel =
    visibleConfig.navigation.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )?.label ?? visibleConfig.label;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const signOut = async () => {
    await auth.signOut();
    router.replace('/login');
  };

  const toggleNavigationLayout = () => {
    const nextLayout = navigationLayout === 'side' ? 'top' : 'side';
    window.localStorage.setItem(NAVIGATION_LAYOUT_STORAGE_KEY, nextLayout);
    window.dispatchEvent(new Event(NAVIGATION_LAYOUT_CHANGE_EVENT));
  };

  return (
    <div
      className={[
        appClass,
        navigationLayout === 'top' ? styles['appTopNavigation'] : '',
        fullPageEventEditor ? styles['appEventEditor'] : '',
        eventWorkspace ? styles['appEventWorkspace'] : '',
        'partner-v3-app',
      ]
        .filter(Boolean)
        .join(' ')}
      data-navigation-layout={navigationLayout}
      data-studio-role={studio}
    >
      {!fullPageEventEditor && navigationLayout === 'side' ? (
        <PartnerSidebar
          config={visibleConfig}
          pathname={pathname}
          onLayoutToggle={toggleNavigationLayout}
        />
      ) : null}
      <div className={styles['main']}>
        {!fullPageEventEditor ? (
          <PartnerTopbar
            config={visibleConfig}
            settingsHref={
              isTabVisibleForAccess(`/partner/${studio}/settings`, auth.tabVisibility)
                ? `/partner/${studio}/settings`
                : undefined
            }
            activeLabel={activeLabel}
            userName={userName}
            studio={studio}
            organizationId={auth.profile?.activeMembership?.partnerId ?? null}
            navigationLayout={navigationLayout}
            mobileOpen={mobileOpen}
            onMobileToggle={() => {
              setMobileOpen((value) => !value);
            }}
            onLayoutToggle={toggleNavigationLayout}
            onSignOut={() => void signOut()}
          />
        ) : null}
        <main className={fullPageEventEditor ? styles['contentEventEditor'] : styles['content']}>
          {children}
        </main>
      </div>
      {!fullPageEventEditor ? (
        <MobileNavigation
          config={visibleConfig}
          pathname={pathname}
          open={mobileOpen}
          onClose={() => {
            setMobileOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
