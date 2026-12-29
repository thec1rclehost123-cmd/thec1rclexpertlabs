import ui from '@/components/ui/ui.module.css';

import styles from './Tickets.module.css';

import type { ReactNode } from 'react';

/** The page under every wallet screen: list on the left, the open night on the right. */
export function WalletFrame({
  list,
  pane,
}: {
  readonly list: ReactNode;
  readonly pane: ReactNode;
}) {
  return (
    <div className={ui['page']}>
      <div className={styles['frame']}>
        {list}
        {pane}
      </div>
    </div>
  );
}

export function WalletTitle() {
  return <h1 className={styles['title']}>Your tickets</h1>;
}

/** Empty ticket outlines, behind a message or while tickets load. */
export function Ghosts({ busy = false }: { readonly busy?: boolean }) {
  return (
    <div aria-hidden="true" className={styles['ghosts']} data-busy={busy}>
      <span />
      <span />
      <span />
    </div>
  );
}

/** Same shape as the finished page, so nothing jumps when the tickets arrive. */
export function WalletLoading({ label }: { readonly label: string }) {
  return (
    <WalletFrame
      list={
        <section className={styles['left']} aria-busy="true">
          <WalletTitle />
          <p role="status" className={ui['hidden']}>
            {label}
          </p>
          <span aria-hidden="true" className={styles['ghostTabs']} />
          <Ghosts busy />
        </section>
      }
      pane={
        <div aria-hidden="true" className={`${styles['right'] ?? ''} ${ui['onlyDesktop'] ?? ''}`}>
          <div className={styles['inside']}>
            <span className={styles['ghostPass']} />
          </div>
        </div>
      }
    />
  );
}
