# Archived pre-baseline migrations

These 9 migration folders predate `20260802092830_baseline` in `prisma/migrations/`.
They're kept here for historical reference only — Prisma's CLI only reads
`prisma/migrations/`, so this directory has no effect on `migrate dev`/`deploy`/`status`.

## Why they were archived

The project's migration history had drifted from the actual database for several
reasons accumulated over time:

- Three early migrations (`add_dashboard_progress_tracking`, `refine_dashboard_progress_schema`,
  `add_chapter_lesson`) were applied and recorded in `_prisma_migrations`, then their
  folders were removed from the repo without ever being squashed properly.
- `20260726185158_reconcile_live_schema`, `20260727084106_add_learning_content_hierarchy`,
  and `20260727135443_add_chapter_board_scoping` contain real SQL but were recorded via
  `prisma migrate resolve --applied` (`applied_steps_count: 0`) rather than actually run —
  an earlier attempt at fixing the same kind of drift.
- Two later schema changes (RAG's `Document`/`DocumentChunk` models, and the CMS
  milestone's `Role`/`Media`/versioning/status fields) were applied via `prisma db push`
  with no migration file at all.

`prisma migrate diff` from the live database to `prisma/schema.prisma` confirmed **zero
schema drift** — the database always matched the schema file. The problem was purely
migration-history bookkeeping. See `docs/database.md` for the current, restored workflow.

## What replaced them

A single baseline migration, `prisma/migrations/20260802092830_baseline/`, generated via
`prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma`, then marked
applied with `prisma migrate resolve --applied` (bookkeeping only — no SQL was run against
the live database, since it already had this exact schema). The stale rows for the
migrations archived here were then deleted from `_prisma_migrations`, leaving only the
baseline row. `prisma migrate dev` and `prisma migrate status` both confirm the database
is now in sync with zero pending changes.
