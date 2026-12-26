import { useEffect, useRef, useState, type ReactNode } from 'react';

import { CloseIcon } from '@c1rcle/icons';

import { IconButton } from './IconButton';
import styles from './partner-v3.module.css';

const DRAWER_EXIT_MS = 220;

export function Drawer({
  open,
  label,
  onClose,
  header,
  children,
}: {
  readonly open: boolean;
  readonly label: string;
  readonly onClose: () => void;
  /** Replaces the default uppercase label shown at the top of the drawer. */
  readonly header?: ReactNode;
  readonly children: ReactNode;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  // Keep the drawer mounted while it animates out, then unmount.
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setMounted(false), DRAWER_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open && mounted) closeButtonRef.current?.focus();
  }, [open, mounted]);

  if (!open && !mounted) return null;

  return (
    <div
      className={styles['overlayRoot']}
      role="presentation"
      data-state={open ? 'open' : 'closed'}
    >
      <button
        type="button"
        className={styles['overlayScrim']}
        aria-label="Close navigation"
        onClick={onClose}
      />
      <aside className={styles['drawer']} role="dialog" aria-modal="true" aria-label={label}>
        <div className={styles['drawerHeader']}>
          {header ?? <span>{label}</span>}
          <IconButton ref={closeButtonRef} label="Close navigation" onClick={onClose}>
            <CloseIcon size={18} aria-hidden="true" />
          </IconButton>
        </div>
        {children}
      </aside>
    </div>
  );
}
