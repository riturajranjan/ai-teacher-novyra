# Architecture

Novyra Academy AI is a Next.js 16 (App Router, Turbopack) application backed by
Postgres via Prisma. This document covers the folder structure, the DAL/Server
Action pattern used throughout, routing, and authentication.

> **Note on Next.js version**: this project pins `next@16.2.10`, which is newer
> than most training data. Route params and `cookies()`/`headers()` are
> **async** (`params: Promise<{...}>`, `await params`) — see any file under
> `src/app/*/[id]/page.tsx` for the pattern. Check
> `node_modules/next/dist/docs/` before assuming an older-Next API shape.

## Folder structure

```
prisma/
  schema.prisma          # single source of truth for the data model
  migrations/            # active migration history (see docs/database.md)
  migrations_archive/    # pre-baseline migrations, kept for reference only
  seed.ts                # idempotent seed script (catalog data + demo/admin users)
  seed/                  # seed sub-modules (content.ts, demoUser.ts, adminUser.ts)

src/
  app/                    # Next.js App Router — pages, layouts, route handlers
    (auth)/               # route group: login/signup/forgot-password/reset-password
    (onboarding)/         # route group: board -> class -> goal-selection ->
                          #   learning-style -> subjects -> study-plan -> ai-personalization
    admin/                # CMS — Super Admin / Content Admin only (see below)
    api/                  # Route Handlers (auth callback, AI chat stream, media serving)
    actions/              # Server Actions ("use server"), one file per feature area
      admin/              # admin-only Server Actions (mirrors app/admin/* entities)
    dashboard/, subject/, quiz/, progress/, settings/, smart-notes/, ai-classroom/
                          # the authenticated student app

  components/             # React components, organized to mirror src/app/*
    ui/                   # low-level primitives (Button, Input, Dialog, ...) built on @base-ui/react
    admin/                # CMS admin UI (forms, block editor, media picker, shared bits)
    <feature>/            # one folder per feature area, usually with an index.ts barrel

  lib/                    # server-side logic — the DAL, business logic, and integrations
    dal.ts, contentDal.ts, quizDal.ts, ...   # student-facing DAL (see "DAL pattern" below)
    admin/                # admin-only DAL, one file per CMS entity
    ai/                   # AI provider abstraction, prompts, context building, chat service
    rag/                  # retrieval-augmented generation (ingestion, embeddings, vector store)
    media/                # media storage abstraction (Local real, S3/Cloudinary stubbed)
    validation/           # Zod schemas, one file per feature area
      admin/              # Zod schemas for the CMS
    rbac.ts               # role-based access control (requireAdmin/requireSuperAdmin)
    auth.ts               # NextAuth (Auth.js v5) configuration
    prisma.ts             # the shared PrismaClient instance

  hooks/                  # client-side React hooks (one per stateful UI flow)
  constants/              # static display data (icons, copy) — not persisted
  types/                  # hand-written types not derived from Prisma
  test/                   # test-only setup (e.g. the `server-only` stub for Vitest)

docs/                     # this directory
.github/workflows/        # CI
```

## The DAL pattern

All database access goes through a **Data Access Layer** — plain async
functions in `src/lib/*.ts` or `src/lib/admin/*.ts`, never a raw Prisma call
from inside a component or page. Two parallel DALs exist, deliberately kept
separate:

- **Student-facing** (`src/lib/dal.ts`, `contentDal.ts`, `quizDal.ts`, `ai/chatDal.ts`, ...):
  every function re-derives the current user via `getCurrentUser()`/`requireUser()`
  and scopes every query to that user's own data — a lesson, subject, or quiz
  that exists but doesn't belong to the caller resolves to `null`, identical to
  one that doesn't exist at all. Callers then `notFound()`/`redirect()`.
- **Admin/CMS** (`src/lib/admin/*.ts`): no auth check inside the DAL itself —
  permission checks (`requireAdmin()`/`requireSuperAdmin()`, see `src/lib/rbac.ts`)
  happen one layer up, in the Server Action or the page/layout that calls it.
  This keeps the DAL a pure data-access layer and the permission model in one
  place (`src/lib/rbac.ts`) rather than duplicated per query.

Conventions across both DALs:

- Read functions are wrapped in React's `cache()` so multiple call sites within
  the same request/render dedupe to one query.
- Files start with `import "server-only"` so an accidental client-side import
  fails at build time rather than leaking a DB credential into a bundle.
- No raw SQL (`$queryRaw`/`$executeRaw`) anywhere in application code — see
  `docs/database.md` for how full-text search and JSON fields are handled
  without it.
- Every admin write DAL (`create`/`update`) takes an explicit `updatedById`
  argument and bumps `version`, rather than trusting a session lookup inside
  the DAL — the caller (a Server Action, which already resolved the acting
  admin) passes it through.
- Destructive DAL operations (`deleteX`) that could cascade into real user
  data return a `{ ok: true } | { ok: false; reason: string }` result instead
  of unconditionally deleting — see `src/lib/admin/lessonDal.ts` /
  `quizDal.ts` for the guard logic (blocked while students have completions,
  notes, or recorded quiz responses).

## Server Actions

Mutations are Next.js Server Actions (`"use server"` files under
`src/app/actions/`), called directly from Client Components — not routed
through a REST API. Two call conventions coexist by design:

- **Simple auth forms** (`src/app/actions/auth.ts`): the classic
  `useActionState` + `FormData` shape — `login(prevState, formData)`.
- **Everything else** (lesson/quiz/flashcard/admin actions): the action takes
  a plain parsed object and is invoked from a Client Component via
  `useTransition` + a direct `await action(input)` call, e.g.
  `completeLesson({ lessonId })` in `src/components/lesson/LessonCompleteButton.tsx`.
  This is the pattern for anything with structured or nested input (a quiz's
  questions/options, a lesson's content blocks) where `FormData` would be
  awkward.

Every action re-validates with Zod (`src/lib/validation/**`) before touching
the DAL — never trust that a Client Component's own validation ran — and
calls `revalidatePath()` for every route whose cached data the mutation
affects.

## Routing

- **Route groups** (`(auth)`, `(onboarding)`) share a layout without adding a
  URL segment. `admin/` and everything else is a plain folder — the URL
  matches the path.
- **`proxy.ts`** (the Next.js middleware, renamed by convention in this repo)
  does _authenticate-only_ gating: signed-out users get redirected to
  `/login` for any non-public route. It cannot do more than that because
  Prisma can't run in the proxy/edge runtime — anything requiring a DB read
  (onboarding-completion state, admin role) is deferred to the relevant
  layout/page as a Server Component.
- **Role gating for `/admin/**`** happens in `src/app/admin/layout.tsx` via
  `requireAdmin()` — wrong role gets `notFound()`, not a 403, so the CMS
  doesn't confirm its own existence to a signed-in student. `/admin/users` adds
  a second, tighter `requireSuperAdmin()` check at the page level.

## Authentication flow

Auth.js v5 (`next-auth@5.0.0-beta`) with the **Credentials provider only**
(`src/lib/auth.ts`) — email + bcrypt-hashed password, JWT sessions (Credentials
doesn't support database sessions in Auth.js). Flow:

1. `signup`/`login` Server Actions (`src/app/actions/auth.ts`) validate with
   Zod, hash/verify via `src/lib/password.ts` (bcryptjs), and call
   `signIn("credentials", ...)`.
2. The `jwt`/`session` callbacks in `src/lib/auth.ts` copy `user.id` onto the
   token and then onto `session.user.id`, so every DAL call can trust
   `session.user.id` without a second lookup.
3. `getCurrentUser()` (`src/lib/dal.ts`) is the single source of truth for "who
   is making this request" — it calls `auth()`, then re-fetches the user row
   (including `role`) from Postgres. Every protected Server Component and
   Server Action goes through this function or `requireUser()`
   (redirects to `/login` if absent), never trusts client-supplied identity.
4. Role-based checks (`requireAdmin()`, `requireSuperAdmin()`,
   `src/lib/rbac.ts`) layer on top of `getCurrentUser()` for the CMS.

Password reset uses a `PasswordResetToken` table with a logged (not emailed —
no email provider is wired up) reset link.

## AI and RAG

See `docs/ai.md` for the provider abstraction, prompt/context building, chat
persistence, and the retrieval-augmented-generation pipeline.

## Database

See `docs/database.md` for the full schema, model relationships, the
migration workflow, and how full-text search works without raw SQL.
