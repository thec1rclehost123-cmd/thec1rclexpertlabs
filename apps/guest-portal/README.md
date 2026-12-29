# C1RCLE Guest Portal

The customer-facing application. Discover, book and manage experiences.

**Audience:** End customers (unauthenticated and signed-in guests).

This application **builds, runs, tests and deploys entirely on its own**. It shares
code with the other applications only through `packages/*`, and it may never
import from `apps/*` — that is enforced by lint and by `pnpm boundaries`.

## Run it

```bash
cp .env.example .env.local     # then fill in the values
pnpm install                   # from the repository root
pnpm --filter @c1rcle/app-guest-portal dev
```

Dev server: <http://localhost:3000>

## Its scripts

| Command          | What it does                                |
| ---------------- | ------------------------------------------- |
| `pnpm dev`       | Dev server on port 3000 (Turbopack)         |
| `pnpm build`     | Production build                            |
| `pnpm start`     | Serve the production build on port 3000     |
| `pnpm lint`      | ESLint, including the architecture rules    |
| `pnpm typecheck` | `tsc` with the shared strict config         |
| `pnpm test`      | Vitest unit and component tests             |
| `pnpm test:e2e`  | Playwright, against a real production build |

Build only this app and the packages it actually uses:

```bash
pnpm turbo run build --filter=@c1rcle/app-guest-portal
```

## Layout

```
src/
  app/          App Router — routes, layouts, loading and error boundaries
  components/   Components specific to THIS application
  features/     Feature modules (co-located UI, hooks and schemas)
  lib/          App-local helpers and identity (title, navigation)
  design/       The approved design on sample data, at /design (see docs/design-pages.md)
e2e/            Playwright specs
```

If something here starts being useful to a second application, it moves into
`packages/` — it does not get copied.

## Environment

Every variable is declared in `packages/config/src/schema.ts` and validated at
startup. A missing or malformed value **fails the build** rather than producing a
half-working page. See `.env.example`.

## Deployment

Deployed independently of the other applications. `vercel.json` pins the
build to this directory; `Dockerfile` is the portable equivalent. A failure in
this application cannot affect the others.
