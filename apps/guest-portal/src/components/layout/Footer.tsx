import Image from 'next/image';
import Link from 'next/link';

import styles from '../ui/ui.module.css';

export interface FooterLinkItem {
  label: string;
  href: string;
}

export const footerLinks: FooterLinkItem[] = [
  { label: 'Explore', href: '/explore' },
  { label: 'Get the app', href: '/app' },
  { label: 'Help', href: '/help' },
  { label: 'About', href: '/about' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Refunds', href: '/refunds' },
];

export function Footer() {
  return (
    <footer className={styles['footer']}>
      <div className={styles['footerRow']}>
        <Link href="/" className={styles['brand']}>
          <Image src="/c1rcle-logo.webp" alt="" width={60} height={60} />
          <span>
            <span className={styles['brandName']}>THE C1RCLE</span>
            <span className={styles['brandText']}>Find tonight. Bring your people.</span>
          </span>
        </Link>
        <nav aria-label="Footer" className={styles['footerLinks']}>
          {footerLinks.map((link) => (
            <Link key={link.label} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className={styles['copyright']}>© 2026 THE C1RCLE, Pune</p>
    </footer>
  );
}
