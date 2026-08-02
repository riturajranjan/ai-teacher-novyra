# Deployment

## Runtime requirements

- **Node 22.x** (`.nvmrc`, `package.json#engines`). Next.js 16.2.10 requires
  Node ≥20.9; this project standardizes on 22 LTS specifically — build and
  deploy environments must match (`nvm use` picks up `.nvmrc` automatically).
- **Postgres** (developed against Neon). Two connection strings:
  `DATABASE_URL` (pooled, via PgBouncer — used by the running app) and
  `DIRECT_URL` (unpooled — required by Prisma for migrations; also used by
  `prisma/seed.ts`, since a long sequential seed script over a pooled
  connection has previously hung mid-run with no error).

## Environment variables

See `.env.example` for the full list with descriptions. Required:
`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (`openssl rand -base64 32`),
`NEXT_PUBLIC_APP_URL`. Optional: `ANTHROPIC_API_KEY` (AI Teacher falls back to
a mock provider without it — safe for a preview deploy), `MEDIA_PROVIDER`
(defaults to `local` — see the caveat below), `SEED_ADMIN_EMAIL`/
`SEED_ADMIN_PASSWORD` (fixed CMS admin credentials for a hosted seed run,
instead of a randomly generated password printed to a console you may not
control).

## Build and start

```bash
npm ci
npx prisma migrate deploy   # applies pending migrations, never resets, no prompts
npm run build
npm run start
```

`npm ci` triggers `postinstall` → `prisma generate` automatically. `npm run
db:seed` (`prisma/seed.ts`) is idempotent and safe to (re-)run against a
freshly migrated database, but is a one-time bootstrap step, not part of the
build — run it manually when standing up a new environment.

## CI

`.github/workflows/ci.yml` runs on every push/PR to `main`: install → lint →
type-check → `prisma validate` → `vitest run` → `build`. It uses a
placeholder `DATABASE_URL` (never a real one in a workflow file) — safe
because nothing in the validate/test/build path opens a real connection
(every test mocks `@/lib/prisma`; no page performs data fetching during
static generation). CI does **not** run `prisma migrate deploy` — that's a
deployment-time step against the real database, not a CI verification step.

## Media storage caveat

`MEDIA_PROVIDER=local` (the default) writes uploaded files to
`<repo>/storage/uploads/` on the **local filesystem** — this works for a
traditional long-running server (a VM, a container with a persistent volume)
but **not** for a serverless/edge deployment target (e.g. Vercel's default
Node runtime), where the filesystem is ephemeral and not shared across
invocations. Before deploying the CMS's media upload feature to a serverless
target, either:

- implement the S3 or Cloudinary provider (`src/lib/media/providers/`) —
  both are currently typed stubs that throw `"not configured yet"` — and set
  `MEDIA_PROVIDER` accordingly, or
- deploy to a target with a persistent, shared filesystem.

This is tracked as known technical debt, not silently broken — the stub
providers fail loudly (a thrown error surfaces to the admin as an upload
error) rather than pretending to succeed.

## Rollback

Since `prisma migrate deploy` only ever applies forward migrations (no
down-migrations are generated), rolling back a bad deploy means rolling back
the application code to a version compatible with the current database
schema, not reversing the migration. Plan schema changes to be
backward-compatible for at least one deploy (additive columns/tables, not
renames/drops) when a rollback needs to stay possible.
