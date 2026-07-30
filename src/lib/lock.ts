/**
 * Lock state is derived, never stored — same rule as progress.ts. Sequential
 * unlock: a chapter stays locked until every earlier chapter (by order) is
 * 100% complete; a lesson stays locked until the previous lesson in its
 * chapter is completed, unless it's a free preview or its own chapter is
 * still locked.
 */

/** True unless every chapter before `index` (in order) has 100% progress. The first chapter (index 0) is never locked. */
export function computeChapterLocked(index: number, chapterProgressPercents: number[]): boolean {
  return chapterProgressPercents.slice(0, index).some((progress) => progress < 100);
}

export interface LessonLockInput {
  isPreview: boolean;
  completed: boolean;
}

/**
 * A preview lesson is never locked. Otherwise a locked chapter locks every
 * lesson in it; within an unlocked chapter, the first lesson is always
 * unlocked and each following lesson unlocks once the previous one is
 * completed.
 */
export function computeLessonLocked(index: number, lessons: LessonLockInput[], chapterLocked: boolean): boolean {
  const lesson = lessons[index];
  if (lesson.isPreview) return false;
  if (chapterLocked) return true;
  if (index === 0) return false;
  return !lessons[index - 1].completed;
}
