import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/dal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema, lessonIdParamSchema } from "@/lib/validation/lesson";
import { quizIdParamSchema } from "@/lib/validation/quiz";
import { getQuizForPlayer } from "@/lib/quizDal";
import { getLessonNavigation } from "@/lib/contentDal";
import QuizPlayerPage from "@/components/quiz-player/QuizPlayerPage";

export default async function QuizRoute({
  params,
}: {
  params: Promise<{ id: string; chapterId: string; lessonId: string; quizId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id, chapterId, lessonId, quizId } = await params;
  const parsedSubjectId = subjectIdParamSchema.safeParse(id);
  const parsedChapterId = chapterIdParamSchema.safeParse(chapterId);
  const parsedLessonId = lessonIdParamSchema.safeParse(lessonId);
  const parsedQuizId = quizIdParamSchema.safeParse(quizId);
  if (!parsedSubjectId.success || !parsedChapterId.success || !parsedLessonId.success || !parsedQuizId.success) {
    notFound();
  }

  // Ownership-scoped across the full hierarchy (subject -> chapter -> lesson
  // -> quiz); a mismatch anywhere resolves to null, same as an invalid id.
  const quiz = await getQuizForPlayer(parsedSubjectId.data, parsedChapterId.data, parsedLessonId.data, parsedQuizId.data);
  if (!quiz) notFound();

  const lessonHref = `/subject/${parsedSubjectId.data}/chapter/${parsedChapterId.data}/lesson/${parsedLessonId.data}`;

  // Reuses the same navigation the lesson page uses, so "Continue Learning"
  // on the results screen goes to the same next lesson (or chapter, if none).
  const navigation = await getLessonNavigation(parsedSubjectId.data, parsedChapterId.data, parsedLessonId.data);
  const continueHref = navigation?.nextLesson?.href ?? navigation?.chapterHref ?? lessonHref;

  return <QuizPlayerPage quiz={quiz} lessonHref={lessonHref} continueHref={continueHref} />;
}
