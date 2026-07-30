import { computeChapterProgress } from "./progress";
import { computeLessonLocked, type LessonLockInput } from "./lock";

export interface LessonStateInput {
  id: string;
  isPreview: boolean;
  estimatedMinutes: number | null;
}

export interface LessonState {
  id: string;
  isCompleted: boolean;
  isLocked: boolean;
}

export interface ChapterLearningState {
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  completionPercent: number;
  estimatedRemainingMinutes: number;
  /** First lesson that is both incomplete and unlocked — "unlocked" matters: when the whole chapter is locked, this is null even though incomplete lessons exist. */
  nextLessonId: string | null;
  isChapterComplete: boolean;
  lessonStates: LessonState[];
}

/**
 * Single source of truth for chapter-scoped derived state, composing
 * progress.ts + lock.ts — used by both the chapter page (lesson list /
 * continue bar) and the lesson page (server-side lock enforcement for a
 * lesson hit directly by URL) so the two routes can never disagree about
 * which lesson is "next" or locked. Nothing here is stored; it's recomputed
 * from LessonCompletion on every request.
 */
export function computeChapterLearningState(
  lessons: LessonStateInput[],
  completedLessonIds: Set<string>,
  chapterLocked: boolean,
): ChapterLearningState {
  const lockInputs: LessonLockInput[] = lessons.map((lesson) => ({
    isPreview: lesson.isPreview,
    completed: completedLessonIds.has(lesson.id),
  }));

  const lessonStates: LessonState[] = lessons.map((lesson, index) => ({
    id: lesson.id,
    isCompleted: completedLessonIds.has(lesson.id),
    isLocked: computeLessonLocked(index, lockInputs, chapterLocked),
  }));

  const completedLessons = lessonStates.filter((lesson) => lesson.isCompleted).length;
  const nextLesson = lessonStates.find((lesson) => !lesson.isCompleted && !lesson.isLocked) ?? null;
  const estimatedRemainingMinutes = lessons
    .filter((lesson) => !completedLessonIds.has(lesson.id))
    .reduce((sum, lesson) => sum + (lesson.estimatedMinutes ?? 0), 0);

  return {
    totalLessons: lessons.length,
    completedLessons,
    remainingLessons: lessons.length - completedLessons,
    completionPercent: computeChapterProgress(
      lessons.map((lesson) => lesson.id),
      completedLessonIds,
    ),
    estimatedRemainingMinutes,
    nextLessonId: nextLesson?.id ?? null,
    isChapterComplete: lessons.length > 0 && completedLessons === lessons.length,
    lessonStates,
  };
}

/** Fails closed: a lessonId absent from this chapter's own state is treated as locked. */
export function isLessonLocked(lessonId: string, state: ChapterLearningState): boolean {
  return state.lessonStates.find((lesson) => lesson.id === lessonId)?.isLocked ?? true;
}
