# Dashboard

The authenticated student home page (`src/app/dashboard/page.tsx`) — one
Server Component read, one render, no per-widget fetching.

## Data: `getDashboardData()`

`src/lib/contentDal.ts#getDashboardData` is the single authenticated read the
page needs. It composes several smaller `cache()`-wrapped functions from the
same file plus direct Prisma aggregates, batched into one `Promise.all` where
independent, and returns:

- `user` — id/name/email/image.
- `academicProfile` — board/class titles, daily goal + its minute target
  (`getDailyGoalMinutes`, `src/lib/studyPlan.ts`).
- `subjects: SubjectSummary[]` — every subject the user selected during
  onboarding, each with a **real** chapter/lesson count and progress
  percentage (`getUserSubjects`) — never N+1 per subject; chapters/lessons are
  fetched once for all selected subjects together.
- `todayStudyMinutes` / `todayGoalPercent` — from `StudySession` rows dated
  today, against the daily goal minutes.
- `weeklyStudyMinutes: number[]` — 7 entries, Monday through Sunday, real
  `StudySession` sums per day (not a fabricated heatmap).
- `studyPlan: DashboardStudyPlanTask[] | null` — today's tasks from
  `generateStudyPlan()` (`src/lib/studyPlan.ts`), cross-referenced against
  `StudyTaskCompletion` rows to mark each done/not-done.
- `continueLearning: ContinueLearningItem | null` — the next lesson to resume,
  for whichever subject the user was most recently active in (falls back to
  the first selected subject). See `getSubjectContinueLearning()` — "Start" /
  "Continue" / "Review" label depending on completion state; `null` only for a
  subject with zero lessons, never a fabricated target.
- `progressMetrics` — total study minutes, completed lessons, quiz attempts +
  average score, XP, streak, completed study tasks. All real aggregates
  (`prisma.*.aggregate`/`count`), a brand-new user gets an honest all-zero
  payload, not `null` (`null` on the whole `DashboardData` means "not signed
  in", nothing less).
- `activities: DashboardActivity[]` — the 10 most recent `Activity` rows.
- `recommendations` — `generateRecommendations()` (`src/lib/recommendations.ts`),
  a pure function over the already-computed subjects/streak/goal data (no
  extra queries, no AI call).

## Gamification

`src/lib/gamification.ts` — XP constants per action
(`LESSON_COMPLETION_XP`, `QUIZ_XP_PER_CORRECT_ANSWER`, `FLASHCARD_REVIEW_XP`,
`NOTE_CREATED_XP`) and `computeConsecutiveStreak(dates)`, a pure function over
distinct `StudyTaskCompletion.date` values. XP itself isn't a stored running
total — it's summed on read from `Activity.xp` (`prisma.activity.aggregate`),
so it's always consistent with the underlying activity log, never a
separately-maintained counter that can drift.

Every gamified action (lesson completion, quiz submission, flashcard review,
note creation) writes one generic `Activity` row (`type`, `xp`, and whichever
of `subjectId`/`chapterId`/`lessonId` apply) — there's no per-feature activity
table, by design ("Activity is generic").

## Progress computation

`src/lib/progress.ts` (`computeSubjectProgress`, `computeChapterProgress`) and
`src/lib/lock.ts` (`computeChapterLocked`) are pure functions over lesson-id
sets — chapters unlock sequentially based on the previous chapter's
completion percentage. `src/lib/chapterState.ts` combines both into the
per-lesson locked/unlocked state a chapter page renders. None of this logic
lives in a component — components receive already-computed booleans/percentages.

## Components

`src/components/dashboard/` mirrors the desktop/mobile split used across the
student app (`desktop/`, `mobile/`, shared pieces at the top level) — the page
picks a layout via CSS breakpoints, not a server-side device check.
