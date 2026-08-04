import { redirect } from "next/navigation";

import { getCurrentUser, getLessonDetail } from "@/lib/dal";
import { getUserSubjects, getSubjectContinueLearning } from "@/lib/contentDal";
import { getOrCreateChatSession, getChatMessages, getChatSessionsForUser } from "@/lib/ai/chatDal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema, lessonIdParamSchema } from "@/lib/validation/lesson";
import type { ChatMessageView } from "@/hooks/useAITeacherChat";
import ClassroomPage, {
  type ActiveClassroomContext,
  type ClassroomHistoryItem,
  type ClassroomSuggestion,
} from "@/components/ai-classroom/ClassroomPage";

interface AIClassroomPageProps {
  searchParams: Promise<{ subjectId?: string; chapterId?: string; lessonId?: string }>;
}

function toMessageView(message: { id: string; role: "USER" | "ASSISTANT"; content: string }): ChatMessageView {
  return { id: message.id, role: message.role === "USER" ? "user" : "assistant", content: message.content };
}

/**
 * Every prior chat the current user has started, most recent first — real
 * ChatSession rows (one per lesson) via chatDal, same function the "your AI
 * conversations" listing is documented for. Never a fabricated list.
 */
async function loadHistory(): Promise<ClassroomHistoryItem[]> {
  const sessions = await getChatSessionsForUser();
  return sessions.map((session) => ({
    chatSessionId: session.id,
    updatedAt: session.updatedAt.toISOString(),
    subjectId: session.lesson.chapter.subject.id,
    subjectTitle: session.lesson.chapter.subject.title,
    chapterId: session.lesson.chapter.id,
    chapterTitle: session.lesson.chapter.title,
    lessonId: session.lesson.id,
    lessonTitle: session.lesson.title,
  }));
}

/**
 * "Continue learning" targets across every subject the user has selected —
 * reuses getUserSubjects + getSubjectContinueLearning exactly as the
 * Dashboard does, so the AI Classroom's "pick a lesson" empty state links to
 * the same real next-lesson the rest of the app would send them to.
 */
async function loadSuggestions(): Promise<ClassroomSuggestion[]> {
  const subjects = await getUserSubjects();
  const targets = await Promise.all(subjects.map((subject) => getSubjectContinueLearning(subject.id)));

  return targets
    .filter((target): target is NonNullable<typeof target> => target !== null)
    .map((target) => ({
      subjectId: target.subjectId,
      subjectTitle: target.subjectTitle,
      chapterId: target.chapterId,
      chapterTitle: target.chapterTitle,
      lessonId: target.lessonId,
      lessonTitle: target.lessonTitle,
    }));
}

/**
 * Resolves the ?subjectId&chapterId&lessonId in the URL into a real,
 * ownership-checked chat session — same getOrCreateChatSession the lesson
 * page uses, so this route can never see a different session for the same
 * (user, lesson) pair. Returns null for a missing/invalid/inaccessible
 * lesson rather than throwing — the page renders an honest "no lesson
 * selected" state instead of a 404, since arriving here without params is
 * the expected entry point, not an error.
 */
async function loadActiveContext(
  rawSubjectId: string | undefined,
  rawChapterId: string | undefined,
  rawLessonId: string | undefined,
): Promise<ActiveClassroomContext | null> {
  const subjectId = subjectIdParamSchema.safeParse(rawSubjectId);
  const chapterId = chapterIdParamSchema.safeParse(rawChapterId);
  const lessonId = lessonIdParamSchema.safeParse(rawLessonId);
  if (!subjectId.success || !chapterId.success || !lessonId.success) return null;

  const [chatSession, lesson] = await Promise.all([
    getOrCreateChatSession(subjectId.data, chapterId.data, lessonId.data),
    getLessonDetail(chapterId.data, lessonId.data),
  ]);
  if (!chatSession || !lesson || lesson.chapter.subject.id !== subjectId.data) return null;

  const messages = await getChatMessages(chatSession.id);

  return {
    subjectId: subjectId.data,
    chapterId: chapterId.data,
    lessonId: lessonId.data,
    chatSessionId: chatSession.id,
    subjectTitle: lesson.chapter.subject.title,
    chapterTitle: lesson.chapter.title,
    lessonTitle: lesson.title,
    initialMessages: messages.map(toMessageView),
  };
}

export default async function AIClassroomPage({ searchParams }: AIClassroomPageProps) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;

  const [activeContext, history, suggestions] = await Promise.all([
    loadActiveContext(params.subjectId, params.chapterId, params.lessonId),
    loadHistory(),
    loadSuggestions(),
  ]);

  return <ClassroomPage initialContext={activeContext} initialHistory={history} suggestions={suggestions} />;
}
