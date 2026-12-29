'use client';

import Image, { type ImageProps } from 'next/image';
import { useState, type ReactNode } from 'react';

/** A host's or venue's photo. When there is none, or its link is dead, the fallback shows instead. */
export function EventPhoto({
  src,
  fallback = null,
  frame,
  alt,
  ...image
}: Omit<ImageProps, 'src' | 'onError' | 'unoptimized'> & {
  readonly src: string | null | undefined;
  readonly fallback?: ReactNode;
  /** A box around the photo that goes away with it. */
  readonly frame?: string | undefined;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (!src || failedSource === src) return fallback;
  const photo = (
    <Image
      {...image}
      src={src}
      alt={alt}
      unoptimized
      onError={() => {
        setFailedSource(src);
      }}
    />
  );
  return frame ? <div className={frame}>{photo}</div> : photo;
}
