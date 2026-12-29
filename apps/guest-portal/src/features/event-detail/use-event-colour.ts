'use client';

import { useEffect, useState } from 'react';

import { FALLBACK_EVENT_COLOUR, isPalePoster, pickEventColour } from './event-colour';

const SAMPLE_SIZE = 32;
/** Colours already worked out, so the ticket screen opens in the event's colour at once. */
const known = new Map<string, { colour: string; pale: boolean }>();

/**
 * Works the page colour out from the poster until events store their own. Reading pixels needs the
 * poster's host to allow it (CORS); when it doesn't, the page keeps the fallback colour.
 */
export function useEventColour(source: string | null): { colour: string; pale: boolean } {
  const [found, setFound] = useState<{
    source: string;
    colour: string;
    pale: boolean;
  } | null>(null);

  useEffect(() => {
    if (!source) return;
    let active = true;
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      if (!active) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE_SIZE;
        canvas.height = SAMPLE_SIZE;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const { data } = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        const result = { colour: pickEventColour(data), pale: isPalePoster(data) };
        known.set(source, result);
        setFound({ source, ...result });
      } catch {
        // The poster can be shown but not read. The fallback colour stays.
      }
    };
    image.src = source;
    return () => {
      active = false;
      image.onload = null;
    };
  }, [source]);

  if (found?.source === source) return found;
  const earlier = source === null ? undefined : known.get(source);
  return earlier ?? { colour: FALLBACK_EVENT_COLOUR, pale: false };
}
