import "server-only";
import type { ChatMessageRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, getLessonDetail } from "@/lib/dal";

/**
 * Every function here re-verifies that the chat session belongs to the
 * current user before reading or writing anything keyed by chatSessionId —
 * a client-supplied id is never trusted on its own. This is the one place
 * that rule lives, so no caller can accidentally skip it.
 */
async function getOwnedChatSession(chatSessionId: string) {
  const user = await getCurrentUser();
  if (!user) return null;

  return prisma.chatSession.findFirst({ where: { id: chatSessionId, userId: user.id } });
}

/**
 * One continuing session per (user, lesson) — "reopening" a previous chat
 * means this same row's messages load again, not picking from a session
 * list. Ownership-scoped via getLessonDetail (lesson under a subject the
 * user selected), plus an explicit check that the claimed subjectId in the
 * URL actually matches this lesson's subject — same hierarchy-consistency
 * rule the quiz player route uses.
 */
export async function getOrCreateChatSession(subjectId: number, chapterId: string, lessonId: string) {
  const user = await getCurrentUser();
  if (!user) return null;

  const lesson = await getLessonDetail(chapterId, lessonId);
  if (!lesson || lesson.chapter.subject.id !== subjectId) return null;

  const existing = await prisma.chatSession.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
  });
  if (existing) return existing;

  return prisma.chatSession.create({ data: { userId: user.id, lessonId } });
}

export async function getChatMessages(chatSessionId: string) {
  const owned = await getOwnedChatSession(chatSessionId);
  if (!owned) return [];

  return prisma.chatMessage.findMany({
    where: { chatSessionId },
    orderBy: { createdAt: "asc" },
  });
}

/** Every chat session the current user has ever started, most recently active first — for a "your AI conversations" listing. */
export async function getChatSessionsForUser() {
  const user = await getCurrentUser();
  if (!user) return [];

  return prisma.chatSession.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      lesson: {
        select: {
          id: true,
          title: true,
          chapter: { select: { id: true, title: true, subject: { select: { id: true, title: true } } } },
        },
      },
    },
  });
}

/** Hard-deletes a session and (via cascade) all of its messages. Returns false without deleting anything for a session the current user doesn't own. */
export async function deleteChatSession(chatSessionId: string): Promise<boolean> {
  const owned = await getOwnedChatSession(chatSessionId);
  if (!owned) return false;

  await prisma.chatSession.delete({ where: { id: chatSessionId } });
  return true;
}

export async function persistMessage(chatSessionId: string, role: ChatMessageRole, content: string) {
  const owned = await getOwnedChatSession(chatSessionId);
  if (!owned) throw new Error("Chat session not found or not owned by the current user.");

  return prisma.chatMessage.create({ data: { chatSessionId, role, content } });
}

/** Regenerate/retry support: clears whatever assistant reply followed the last user message, leaving the user's question intact. A no-op when no assistant reply exists yet (the "retry after a failed send" case). */
export async function deleteTrailingAssistantMessages(chatSessionId: string) {
  const owned = await getOwnedChatSession(chatSessionId);
  if (!owned) return;

  const lastUserMessage = await prisma.chatMessage.findFirst({
    where: { chatSessionId, role: "USER" },
    orderBy: { createdAt: "desc" },
  });
  if (!lastUserMessage) return;

  await prisma.chatMessage.deleteMany({
    where: { chatSessionId, role: "ASSISTANT", createdAt: { gt: lastUserMessage.createdAt } },
  });
}

interface AiUsageParams {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

/** Token accounting for one AI Teacher turn. A no-op for a session the current user doesn't own — never records usage against someone else's account. */
export async function recordAiUsage(
  chatSessionId: string,
  { provider, model, inputTokens, outputTokens }: AiUsageParams,
) {
  const owned = await getOwnedChatSession(chatSessionId);
  if (!owned) return;

  await prisma.aiUsageLog.create({
    data: { userId: owned.userId, chatSessionId, provider, model, inputTokens, outputTokens },
  });
}
