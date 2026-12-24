import Image from 'next/image';

import type { ComponentProps } from 'react';

/**
 * `next/image` for catalog artwork. Partner posters can live on any public
 * HTTPS host, which the image optimizer rejects unless every host is listed, so
 * those are served as they are. The site's own images stay optimized.
 */
export function CatalogImage(props: ComponentProps<typeof Image>) {
  const remote = typeof props.src === 'string' && /^https?:/i.test(props.src);
  return <Image {...props} {...(remote ? { unoptimized: true } : {})} />;
}
