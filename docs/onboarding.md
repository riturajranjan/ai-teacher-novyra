# Onboarding

The step-by-step flow a new student completes before reaching the dashboard:
choose a board, then a class, then subjects, then a learning style, then a
daily goal, then a personalization/completion screen.

## Flow and routing

Route group `src/app/(onboarding)/`, one folder per step:

```
/board            -> saveBoardSelection
/class            -> saveClassSelection      (requires a board)
/subjects         -> saveSubjectsSelection   (requires board + class)
/learning-style   -> saveLearningStyleSelection
/goal-selection   -> saveGoalSelection
/ai-personalization  -> completion screen (sets OnboardingProfile.completedAt)
```

`src/lib/onboardingSteps.ts` is the single source of truth for step order and
completion, deliberately dependency-free (no Prisma/`server-only` import) so
it's plain-unit-testable:

- `getFirstMissingRequirementStep(profile)` — the first step whose _required
  field_ is missing, independent of `completedAt`. Never returns
  `"ai-personalization"`, so that page can call it without redirecting to
  itself.
- `getFirstIncompleteStep(profile)` — the same, but does return
  `"ai-personalization"` once every requirement is met but `completedAt` is
  still null. Used to send a returning, incomplete user visiting `/dashboard`
  back to the _right_ step rather than always `/board`.

Study plan generation (`/study-plan`, `src/lib/studyPlan.ts`) is downstream of
onboarding (needs subjects + daily goal + learning styles) but isn't itself a
required onboarding step — it's rendered from data already collected.

## Data model

One `OnboardingProfile` row per user (`@unique` on `userId`):

```
User ── OnboardingProfile ──┬── Board (boardId, optional until step 1)
                             ├── SchoolClass (classId, optional until step 2)
                             ├── UserSubject[] ── Subject (many, step 3)
                             ├── UserLearningStyle[] ── LearningStyle (many, step 4)
                             ├── TargetScore (step 5)
                             └── DailyGoal (step 5)
```

`completedAt: DateTime?` is the single completion flag, recomputed (not just
set once) by `recomputeCompletion()` in `src/app/actions/onboarding.ts` after
_every_ mutation — including ones that could invalidate a previously-complete
profile, e.g. removing the last subject. It's true only while board, class,
≥1 subject, ≥1 learning style, and a daily goal are **all** still valid.

## Server Actions (`src/app/actions/onboarding.ts`)

Each step is one function (`saveBoardSelection`, `saveClassSelection`,
`saveSubjectsSelection`, `saveLearningStyleSelection`, `saveGoalSelection`),
all following the same shape:

1. `requireUser()` — never trust a client-supplied user id.
2. Zod-validate the input (`src/lib/validation/onboarding.ts`).
3. Re-verify the selection is actually **offered** for this user's
   board/class before writing — e.g. `saveClassSelection` checks
   `BoardClass` has a row for `(profile.boardId, classId)`, `saveSubjectsSelection`
   checks `BoardClassSubject` for every subject id. A client bypassing the UI
   can't select a class/subject that isn't actually on offer.
4. Write inside a `$transaction`, ending with `recomputeCompletion(tx, profile.id)`.

Changing the board clears `classId` and every selected subject (class and
subjects only make sense within their original board); changing the class
clears selected subjects the same way.

## DAL reads (`src/lib/dal.ts`)

`getBoards`, `getClassesForBoard(boardId)`, `getSubjectsForBoardClass(boardId, classId)`,
`getLearningStyles`, `getDailyGoals`, `getTargetScores` — plain catalog reads,
`cache()`-wrapped, no user-scoping needed (they're not per-user data).
`getOnboardingProfile()` returns the current user's full profile with every
relation populated, used by onboarding pages, the dashboard, and the AI
context builder alike.

## Client hooks

One hook per step under `src/hooks/` (`useBoard`, `useClass`,
`useLearningStyle`, `useGoalSelection`, `useSubjects`) — local UI state
(selection, pending/error) around the corresponding Server Action, following
the `useState` + `useTransition` + direct-call convention described in
`docs/architecture.md`.
