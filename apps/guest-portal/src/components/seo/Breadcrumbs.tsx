import Link from 'next/link';

import { absoluteClientUrl } from '@/lib/seo/client-site';
import { JsonLd } from '@/lib/seo/json-ld';

export interface BreadcrumbItem {
  readonly label: string;
  readonly href: string;
}

export function Breadcrumbs({ items }: { readonly items: readonly BreadcrumbItem[] }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: absoluteClientUrl(item.href),
    })),
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-[15px] font-medium text-white/75">
        <ol className="flex flex-wrap items-center gap-x-2">
          {items.map((item, index) => (
            <li key={item.href} className="flex items-center gap-2">
              {index === items.length - 1 ? (
                // The page's own name follows right below in large letters.
                <span aria-current="page" className="sr-only">
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center transition-colors hover:text-white"
                >
                  {item.label}
                </Link>
              )}
              {index < items.length - 2 && <span aria-hidden="true">/</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={data} />
    </>
  );
}
