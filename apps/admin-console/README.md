# C1RCLE Admin Console

Internal operations. Users, partners and platform oversight.

**Audience:** C1RCLE staff only. Never exposed to the public internet.

This application **builds, runs, tests and deploys entirely on its own**. It shares
code with the other two applications only through `packages/*`, and it may never
import from `apps/*` — that is enforced by lint and by `pnpm boundaries`.

## Run it

Requires Node `^22.13.0 || >=24` and pnpm `>=10` (see the root `package.json`).

### First time setup

Run from the **repository root**:

```bash
# 1. Environment file (then edit the values if needed)
cp apps/admin-console/.env.example apps/admin-console/.env.local

# 2. Install dependencies
pnpm install

# 3. Build the shared packages — the app imports them from their compiled
#    dist/ folders, so it fails with "Cannot find module '@c1rcle/...'"
#    until this has run
pnpm turbo run build --filter=@c1rcle/app-admin-console^...
```

### Start the server

```bash
# Development (hot reload) — from the repository root
pnpm --filter @c1rcle/app-admin-console dev
```

Dev server: <http://localhost:3002>. Stop it with `Ctrl+C`.

Production build, served locally:

```bash
pnpm turbo run build --filter=@c1rcle/app-admin-console
pnpm --filter @c1rcle/app-admin-console start
```

After changing anything in `packages/*`, re-run step 3 so the app picks it up.

### Backend

All data and login requests go to the API gateway at `NEXT_PUBLIC_API_BASE_URL`
(default `http://localhost:8080`). The gateway is **not part of this repository**.
Start it separately, or point `NEXT_PUBLIC_API_BASE_URL` in `.env.local` at a
running dev/staging gateway and restart the dev server. While it is unreachable,
the UI loads but login returns `503 The authentication service is unavailable.`

**Remote gateway without CORS (recommended for local dev).** Route every call
through this app's server instead of letting the browser hit the gateway
directly. In `.env.local`:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002/gateway
API_PROXY_TARGET=https://your-gateway-url        # server-only, never in the bundle
```

`next.config.ts` then forwards `/gateway/*` to `API_PROXY_TARGET` server-side.
Restart the dev server after changing either value.

## Its scripts

| Command          | What it does                                |
| ---------------- | ------------------------------------------- |
| `pnpm dev`       | Dev server on port 3002 (Turbopack)         |
| `pnpm build`     | Production build                            |
| `pnpm start`     | Serve the production build on port 3002     |
| `pnpm lint`      | ESLint, including the architecture rules    |
| `pnpm typecheck` | `tsc` with the shared strict config         |
| `pnpm test`      | Vitest unit and component tests             |
| `pnpm test:e2e`  | Playwright, against a real production build |

Build only this app and the packages it actually uses:

```bash
pnpm turbo run build --filter=@c1rcle/app-admin-console
```

## Layout

```
src/
  app/          App Router — routes, layouts, loading and error boundaries
  components/   Components specific to THIS application
  features/     Feature modules (co-located UI, hooks and schemas)
  lib/          App-local helpers and identity (title, navigation)
e2e/            Playwright specs
```

If something here starts being useful to a second application, it moves into
`packages/` — it does not get copied.

## Environment

Every variable is declared in `packages/config/src/schema.ts` and validated at
startup. A missing or malformed value **fails the build** rather than producing a
half-working page. See `.env.example`.

## Deployment

Deployed independently of the other two applications. `vercel.json` pins the
build to this directory; `Dockerfile` is the portable equivalent. A failure in
this application cannot affect the others.
