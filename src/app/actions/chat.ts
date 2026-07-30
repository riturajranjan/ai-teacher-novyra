"use server";

import { requireUser } from "@/lib/dal";
import {
  getOrCreateChatSession,
  getChatSessionsForUser,
  getChatMessages,
  deleteChatSession as deleteChatSessionRow,
} from "@/lib/ai/chatDal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema, lessonIdParamSchema } from "@/lib/validation/lesson";
import { chatSessionIdSchema } from "@/lib/validation/chat";

export type CreateChatSessionState =
  | { error: string }
  | { chatSessionId: string }
  | undefined;

/**
 * Reopens the one continuing session for this (user, lesson) if it exists,
 * or starts a new one — never a fresh session per call. Ownership of the
 * lesson (and hierarchy consistency between subjectId/chapterId/lessonId) is
 * re-verified inside getOrCreateChatSession, not trusted from the caller.
 */
export async function createChatSession(input: {
  subjectId: number;
  chapterId: string;
  lessonId: string;
}): Promise<CreateChatSessionState> {
  await requireUser();

  const subjectId = subjectIdParamSchema.safeParse(input.subjectId);
  const chapterId = chapterIdParamSchema.safeParse(input.chapterId);
  const lessonId = lessonIdParamSchema.safeParse(input.lessonId);
  if (!subjectId.success || !chapterId.success || !lessonId.success) {
    return { error: "Invalid request." };
  }

  const session = await getOrCreateChatSession(subjectId.data, chapterId.data, lessonId.data);
  if (!session) return { error: "This lesson isn't available." };

  return { chatSessionId: session.id };
}

/** Every chat session the current user has started, most recently active first. */
export async function getChatSessions() {
  await requireUser();
  return getChatSessionsForUser();
}

export type GetChatHistoryState = { error: string } | { messages: Awaited<ReturnType<typeof getChatMessages>> };

/** Ownership is enforced inside getChatMessages — a session id for another user's chat returns an empty result, not an error, so this never leaks whether the id exists. */
export async function getChatHistory(input: { sessionId: string }): Promise<GetChatHistoryState> {
  await requireUser();

  const parsed = chatSessionIdSchema.safeParse(input.sessionId);
  if (!parsed.success) return { error: "Invalid request." };

  return { messages: await getChatMessages(parsed.data) };
}

export type DeleteChatSessionState = { error: string } | { success: true } | undefined;

export async function deleteChatSession(input: { sessionId: string }): Promise<DeleteChatSessionState> {
  await requireUser();

  const parsed = chatSessionIdSchema.safeParse(input.sessionId);
  if (!parsed.success) return { error: "Invalid request." };

  const deleted = await deleteChatSessionRow(parsed.data);
  if (!deleted) return { error: "Chat session not found." };

  return { success: true };
}
