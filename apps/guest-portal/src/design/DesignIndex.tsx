import { DESIGN_BASE, DESIGN_GROUPS } from './routes';

/** A list of every designed page, for building and testing. */
export function DesignIndex() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-12">
      <h1 className="text-4xl font-bold tracking-tight">Every page</h1>
      <p className="mt-3 max-w-2xl text-lg text-white/75">
        The approved design on sample data. Nothing here is connected to the server, and no payment
        is real. Any email and any 6 digits log you in.
      </p>
      <div className="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
        {DESIGN_GROUPS.map((group) => (
          <section key={group.title}>
            <h2 className="text-xl font-semibold">{group.title}</h2>
            <p className="mt-1 text-sm text-white/65">Belongs at: {group.real}</p>
            <ul className="mt-3">
              {group.links.map((link) => (
                <li key={link.name} className="border-t border-white/15">
                  {/* A full page load, so each page starts fresh with its own styles. */}
                  <a
                    href={`${DESIGN_BASE}/${link.name}`}
                    className="flex min-h-11 items-center text-[#FF6B3F] hover:underline"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
