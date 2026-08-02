# Database

Postgres (hosted on Neon) via Prisma 6. Schema lives entirely in
`prisma/schema.prisma` — there is no raw SQL anywhere in application code
(see [No raw SQL](#no-raw-sql) below for how the exceptions to that are handled).

## Model relationships

### Content hierarchy

```
Board ──┬── BoardClass ──┬── SchoolClass
        └── BoardClassSubject ── Subject
                                    │
                                 Chapter (scoped to a Subject, optionally to one Board)
                                    │
                                  Lesson
                                 ┌──┴──┬──────────┐
                              Quiz  Flashcard   (Note, ChatSession — user-scoped)
                                │
                             Question ── QuestionOption
```

- `Board`/`SchoolClass`/`Subject` are catalog/reference data (few rows,
  admin-managed) with natural-key IDs chosen at creation (`"cbse"`, `11`, `1`).
  They carry `version`/`updatedById`/timestamps but **no** draft/publish
  `status` — existence itself is the meaningful state, matching how the
  onboarding flow queries them unconditionally.
- `Chapter` is scoped to exactly one `Subject`, and optionally to one `Board`
  (`boardId: null` means visible to every board). `@@unique([subjectId, boardId, order])`.
- `Lesson.content` (plain text, legacy) and `Lesson.contentBlocks` (nullable
  `Json`, the CMS's structured block format — see
  `src/lib/validation/admin/content-blocks.ts`) coexist: the student lesson
  view renders `contentBlocks` when present, falling back to `content`.
- `Quiz` → `Question` → `QuestionOption` is a straightforward tree.
  `QuestionResponse` (a student's answer to one question within one
  `QuizAttempt`) references `QuestionOption` with `onDelete: SetNull` — deleting
  an option only loses which option a past response pointed at, never the
  response row itself. Deleting a `Question` cascades and destroys its
  `QuestionResponse` rows, which is why the admin quiz-update DAL
  (`src/lib/admin/quizDal.ts`) refuses to delete a question that already has
  recorded responses.

### RBAC

`User.role: Role` (`SUPER_ADMIN | CONTENT_ADMIN | STUDENT`, default `STUDENT`).
No separate roles table — a single enum column is sufficient for three roles
and keeps every permission check a plain equality/inclusion test
(`src/lib/rbac.ts`).

### Versioning/audit

Every content entity (`Board`, `SchoolClass`, `Subject`, `Chapter`, `Lesson`,
`Quiz`, `Question`, `Flashcard`) has:

- `version: Int @default(1)` — incremented on every admin update (the DAL's
  job, e.g. `src/lib/admin/chapterDal.ts#updateChapter`), never the caller's.
- `updatedById: String?` — the acting admin's `User.id`, `onDelete: SetNull`
  so deleting a user account doesn't cascade-delete the content they last
  touched.
- `createdAt`/`updatedAt` timestamps.

### Draft/publish status

`ContentStatus` (`PLACEHOLDER | PUBLISHED`) exists on `Chapter`, `Lesson`,
`Quiz`, and `Flashcard`. `PLACEHOLDER` is the CMS's "draft" state — new
content defaults to it. Student-facing queries filter `Quiz`/`Flashcard` to
`status: "PUBLISHED"` (`src/lib/dal.ts#getLessonDetail`,
`src/lib/quizDal.ts#getQuizForPlayer`, the quiz-attempt/flashcard-review
actions) so CMS-authored drafts never leak to students, including via a
direct/guessed URL. `Chapter`'s `PLACEHOLDER` state instead drives a
"Coming Soon" UI treatment on the student side (pre-existing behavior, not
hard-filtered) — see `src/components/subjects/CurriculumPath.tsx`.

### Media

`Media` (provider, key, url, mimeType, size, width?, height?, uploadedById)
tracks every uploaded asset independently of what content block references
it — the same asset can be reused across lessons. See `docs/ai.md`'s sibling
concern, `docs/architecture.md`'s media abstraction section, for the storage
provider interface.

### RAG

`Document`/`DocumentChunk` (see `docs/ai.md`) — metadata fields
(`boardId`/`classId`/`subjectId`/`chapterId`/`lessonId`) are plain scalars,
not relations, so ingesting a document never requires touching the content
hierarchy, and removing content later doesn't cascade-delete ingested
knowledge. `DocumentChunk.embedding` is a plain `Float[]`, not a `pgvector`
column — similarity is computed in application code
(`src/lib/rag/vector-store`), so swapping to `pgvector`/Pinecone/Qdrant later
is a `VectorStore` implementation swap, not a schema change.

## Migration workflow

**As of the Platform Stabilization milestone, `prisma migrate dev` is the
normal workflow again.** Do not use `prisma db push` going forward —
`prisma/migrations_archive/README.md` documents exactly how the project got
into (and out of) migration-history drift from repeated `db push` use, so
that mistake isn't repeated.

For any schema change:

```bash
# 1. Edit prisma/schema.prisma
# 2. Generate + apply the migration, and regenerate the client:
npx prisma migrate dev --name <short_description>
# 3. Commit the new prisma/migrations/<timestamp>_<name>/ folder.
```

In CI/production, migrations are applied with `prisma migrate deploy` (no
interactive prompts, never resets). `npx prisma migrate status` should always
report "Database schema is up to date!" — if it doesn't, stop and diagnose
before running anything destructive (`migrate reset` deletes all data).

## Seeding

`npm run db:seed` (`prisma/seed.ts`) is idempotent (`upsert` throughout) and
seeds: catalog data (boards/classes/subjects/learning styles/target
scores/daily goals + their join tables), learning content
(`prisma/seed/content.ts`), a demo student account with real progress
(`prisma/seed/demoUser.ts`), and one `SUPER_ADMIN` account
(`prisma/seed/adminUser.ts`). Both user seeds print a freshly generated
password to the console on every run — override with `SEED_ADMIN_EMAIL`/
`SEED_ADMIN_PASSWORD` env vars for a fixed account in a hosted environment.

## No raw SQL

Two places would traditionally reach for raw SQL; neither does here:

- **Full-text search** (`src/lib/admin/searchDal.ts`): Prisma's
  `fullTextSearchPostgres` preview feature (enabled in the `generator client`
  block) exposes a native `search` filter (`{ title: { search: "term:*" } }`)
  compiled to Postgres `to_tsquery` under the hood — filtering works without
  `$queryRaw`. The tradeoff: no `ts_rank` relevance ordering (that would need
  raw SQL), so results come back in default order, not ranked by relevance —
  tracked as tech debt.
- **JSON fields** (`Lesson.contentBlocks`): written via Prisma's typed
  `Prisma.JsonNull` sentinel when explicitly clearing the field (a plain
  `null` is invalid for a Json column) — see
  `src/lib/admin/lessonDal.ts#toJsonInput`.
