'use client';

import Image from 'next/image';
import { useState } from 'react';

/** Shows nothing when the picture is missing or broken, so the colour behind it is seen. */
export function PlacePhoto({
  src,
  className,
  sizes,
  first = false,
}: {
  readonly src: string | null;
  readonly className?: string | undefined;
  readonly sizes: string;
  readonly first?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return null;
  return (
    <Image
      src={src}
      alt=""
      fill
      unoptimized
      preload={first}
      sizes={sizes}
      className={className}
      ref={(image) => {
        // A picture can fail before the page is ready to hear about it.
        if (image?.complete && image.naturalWidth === 0 && image.getAttribute('src'))
          setFailed(src);
      }}
      onError={() => {
        setFailed(src);
      }}
    />
  );
}
