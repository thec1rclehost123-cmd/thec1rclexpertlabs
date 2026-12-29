'use client';

import './styles/global.css';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import LinkPreview from './components/LinkPreview.jsx';
import Main from './Main.jsx';
import { DESIGN_BASE, designPath, resolveDesign } from './routes';

function segmentsOf(pathname: string): string[] {
  return pathname.slice(DESIGN_BASE.length).split('/').filter(Boolean).map(decodeURIComponent);
}

/** Runs the design on sample data and keeps the address bar and Back button in step with it. */
export function DesignApp() {
  const pathname = usePathname();
  const main = useRef<Main>(null);
  // The address the design is already showing, so our own changes don't restart it.
  const shown = useRef(pathname);
  const [start, setStart] = useState({ pathname, run: 0 });

  const onPage = useCallback((page: string, detail: unknown) => {
    const next = designPath(page, detail);
    if (next === shown.current) return;
    shown.current = next;
    window.history.pushState(null, '', next);
  }, []);

  useEffect(() => {
    if (pathname === shown.current) return;
    shown.current = pathname;
    const [name = '', id] = segmentsOf(pathname);
    const target = resolveDesign(segmentsOf(pathname));
    // Back to an ordinary page keeps the tickets bought and saved so far.
    if (main.current && target && designPath(name, id) === pathname && target.page === name) {
      const simple = Object.keys(target).every((key) => key === 'page' || key === 'who');
      if (simple) {
        main.current.go(name, target.who);
        return;
      }
    }
    if (main.current && name === 'event' && id !== undefined) {
      main.current.go('event', { ev: id });
      return;
    }
    setStart((was) => ({ pathname, run: was.run + 1 }));
  }, [pathname]);

  const segments = segmentsOf(start.pathname);
  return (
    <div className="c1-design">
      {segments[0] === 'link-preview' ? (
        <LinkPreview ev="lamp" />
      ) : (
        <Main key={start.run} ref={main} {...resolveDesign(segments)} onPage={onPage} />
      )}
    </div>
  );
}
