import { notFound } from 'next/navigation';

import { DesignIndex } from '@/design/DesignIndex';
import { DesignLoader } from '@/design/DesignLoader';
import { resolveDesign } from '@/design/routes';
import { isProductionSeo } from '@/lib/seo/site';

import type { Metadata } from 'next';

interface DesignPageProps {
  readonly params: Promise<{ name?: string[] }>;
}

/** The parts after /design, or the not-found page on the live site and for unknown names. */
async function designSegments({ params }: DesignPageProps): Promise<readonly string[]> {
  if (isProductionSeo()) notFound();
  const segments = ((await params).name ?? []).map(decodeURIComponent);
  const known =
    segments.length === 0 ||
    (segments.length === 1 && segments[0] === 'link-preview') ||
    resolveDesign(segments) !== null;
  if (!known) notFound();
  return segments;
}

export async function generateMetadata(props: DesignPageProps): Promise<Metadata> {
  await designSegments(props);
  return { title: 'Design pages | THE C1RCLE', robots: { index: false, follow: false } };
}

/** Every designed page on sample data. Never available on the live site. */
export default async function DesignPage(props: DesignPageProps) {
  const segments = await designSegments(props);
  if (segments.length === 0) return <DesignIndex />;
  return (
    <>
      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@700;800;900&family=Six+Caps&family=Jacquard+24&family=Gravitas+One&family=Monoton&family=Yatra+One&family=Syncopate:wght@700&family=Sedgwick+Ave+Display&family=Bagel+Fat+One&family=Anton&display=swap"
      />
      <DesignLoader />
    </>
  );
}
