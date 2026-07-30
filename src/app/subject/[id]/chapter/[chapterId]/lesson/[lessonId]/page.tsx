import { notFound, redirect } from "next/navigation";

import { getCurrentUser, getLessonDetail } from "@/lib/dal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema, lessonIdParamSchema } from "@/lib/validation/lesson";
import { getLessonNavigation } from "@/lib/contentDal";
import { getLessonQuizzes } from "@/lib/quizDal";
import { getOrCreateChatSession, getChatMessages } from "@/lib/ai/chatDal";
import type { ChatMessageView } from "@/hooks/useAITeacherChat";
import LessonDetailPage from "@/components/lesson/LessonDetailPage";

export default async function LessonRoute({
  params,
}: {
  params: Promise<{ id: string; chapterId: string; lessonId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id, chapterId, lessonId } = await params;
  const parsedSubjectId = subjectIdParamSchema.safeParse(id);
  const parsedChapterId = chapterIdParamSchema.safeParse(chapterId);
  const parsedLessonId = lessonIdParamSchema.safeParse(lessonId);
  if (!parsedSubjectId.success || !parsedChapterId.success || !parsedLessonId.success) notFound();

  const lesson = await getLessonDetail(parsedChapterId.data, parsedLessonId.data);
  if (!lesson) notFound();

  // Single source of truth for both the progress percentage and the
  // sequential-unlock rule — same function the chapter page's lesson list
  // uses, so the two routes can never disagree about what's locked.
  const navigation = await getLessonNavigation(parsedSubjectId.data, parsedChapterId.data, parsedLessonId.data);
  if (!navigation) notFound();

  // Server-side lock enforcement: a locked lesson resolves to notFound(),
  // same as an invalid id — never trust the UI alone to hide the link.
  if (navigation.isCurrentLessonLocked) notFound();

  const isCompleted = lesson.completions.length > 0;
  const quizzes = await getLessonQuizzes(parsedSubjectId.data, parsedChapterId.data, parsedLessonId.data);

  const chatSession = await getOrCreateChatSession(parsedSubjectId.data, parsedChapterId.data, parsedLessonId.data);
  const chatMessages = chatSession ? await getChatMessages(chatSession.id) : [];
  const initialMessages: ChatMessageView[] = chatMessages.map((message) => ({
    id: message.id,
    role: message.role === "USER" ? "user" : "assistant",
    content: message.content,
  }));

  return (
    <LessonDetailPage
      lesson={lesson}
      chapterProgress={navigation.chapterProgress}
      navigation={navigation}
      isCompleted={isCompleted}
      quizzes={quizzes}
      subjectId={parsedSubjectId.data}
      initialChatMessages={initialMessages}
    />
  );
}
