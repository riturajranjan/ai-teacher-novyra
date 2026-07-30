import { notFound, redirect } from "next/navigation";

import { getCurrentUser, getChapterWithLessons, getSubjectWithChapters, getCompletedLessonIds } from "@/lib/dal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema } from "@/lib/validation/lesson";
import { computeChapterProgress } from "@/lib/progress";
import { computeChapterLocked } from "@/lib/lock";
import { computeChapterLearningState } from "@/lib/chapterState";
import ChapterDetailPage from "@/components/chapter/ChapterDetailPage";

export default async function Chapter({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id, chapterId } = await params;
  const parsedSubjectId = subjectIdParamSchema.safeParse(id);
  const parsedChapterId = chapterIdParamSchema.safeParse(chapterId);
  if (!parsedSubjectId.success || !parsedChapterId.success) notFound();

  const result = await getChapterWithLessons(parsedSubjectId.data, parsedChapterId.data);
  if (!result) notFound();
  const { subject, chapter } = result;

  // Sibling chapters (same subject, real order) are the only way to know
  // whether every earlier chapter is done — the sequential-unlock rule this
  // chapter's own lock state depends on.
  const subjectResult = await getSubjectWithChapters(parsedSubjectId.data);
  const allChapters = subjectResult?.chapters ?? [];
  const allLessonIds = allChapters.flatMap((c) => c.lessons.map((lesson) => lesson.id));
  const completedLessonIds = await getCompletedLessonIds(allLessonIds);

  const allChapterProgress = allChapters.map((c) =>
    computeChapterProgress(
      c.lessons.map((lesson) => lesson.id),
      completedLessonIds,
    ),
  );
  const chapterIndex = allChapters.findIndex((c) => c.id === chapter.id);
  const chapterLocked = chapterIndex === -1 ? false : computeChapterLocked(chapterIndex, allChapterProgress);

  const chapterState = computeChapterLearningState(chapter.lessons, completedLessonIds, chapterLocked);
  const lessonStateById = new Map(chapterState.lessonStates.map((state) => [state.id, state]));
  const lessonsWithMeta = chapter.lessons.map((lesson) => ({
    ...lesson,
    isCompleted: lessonStateById.get(lesson.id)?.isCompleted ?? false,
    isLocked: lessonStateById.get(lesson.id)?.isLocked ?? true,
  }));

  const nextLesson = chapterState.nextLessonId
    ? (lessonsWithMeta.find((lesson) => lesson.id === chapterState.nextLessonId) ?? null)
    : null;
  const continueLesson = nextLesson
    ? {
        id: nextLesson.id,
        title: nextLesson.title,
        href: `/subject/${subject.id}/chapter/${chapter.id}/lesson/${nextLesson.id}`,
      }
    : null;

  return (
    <ChapterDetailPage
      subject={subject}
      chapter={{ ...chapter, lessons: lessonsWithMeta }}
      progress={chapterState.completionPercent}
      continueLesson={continueLesson}
      isChapterComplete={chapterState.isChapterComplete}
      estimatedRemainingMinutes={chapterState.estimatedRemainingMinutes}
    />
  );
}
