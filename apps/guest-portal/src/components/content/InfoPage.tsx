import type { ReactNode } from 'react';

export interface InfoSection {
  readonly heading: string;
  readonly body: readonly ReactNode[];
}

/**
 * Long-form text page used by About, Privacy and Terms. The header keeps the
 * original centered hero (title + tagline); the content sits below it.
 */
export function InfoPage({
  title,
  tagline,
  intro,
  notice,
  updated,
  sections,
}: {
  readonly title: string;
  readonly tagline: string;
  readonly intro: string;
  readonly notice?: string;
  readonly updated?: string;
  readonly sections: readonly InfoSection[];
}) {
  return (
    <div className="relative z-10 mx-auto max-w-6xl px-6 pt-32 pb-20 text-center">
      <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white mb-4">
        {title}
      </h1>
      <p className="text-sm font-medium text-white/50 uppercase tracking-widest">{tagline}</p>

      <div className="mx-auto mt-14 max-w-3xl text-left">
        <p className="text-base leading-7 text-white/65">{intro}</p>
        {updated && (
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
            Last updated {updated}
          </p>
        )}
        {notice && (
          <p role="note" className="mt-4 text-sm leading-6 text-white/45">
            {notice}
          </p>
        )}

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-black uppercase tracking-tight text-white">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-7 text-white/60">
                {section.body.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
