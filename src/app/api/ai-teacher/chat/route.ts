import { NextRequest } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/dal";
import { subjectIdParamSchema } from "@/lib/validation/subject";
import { chapterIdParamSchema, lessonIdParamSchema } from "@/lib/validation/lesson";
import { getOrCreateChatSession } from "@/lib/ai/chatDal";
import { sendMessage, regenerateLastResponse } from "@/lib/ai/chatService";
import { checkAndRecordRateLimit } from "@/lib/ai/rateLimit";

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send"),
    subjectId: subjectIdParamSchema,
    chapterId: chapterIdParamSchema,
    lessonId: lessonIdParamSchema,
    message: z.string().min(1).max(4000),
  }),
  z.object({
    action: z.literal("regenerate"),
    subjectId: subjectIdParamSchema,
    chapterId: chapterIdParamSchema,
    lessonId: lessonIdParamSchema,
  }),
]);

/**
 * Streaming AI Teacher chat endpoint. Ownership (authenticated user, lesson
 * ownership, subject ownership) is fully re-verified here via
 * getOrCreateChatSession — never trusts the client-supplied ids alone.
 * Streams newline-delimited JSON chunks; the client reads the response body
 * with a ReadableStream reader for real token-by-token rendering, and can
 * abort the underlying fetch to stop generation early.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { allowed } = await checkAndRecordRateLimit();
  if (!allowed) {
    return new Response("You've reached the AI Teacher limit for this hour. Try again shortly.", { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(parsed.error.issues[0]?.message ?? "Invalid request", { status: 400 });
  }

  const chatSession = await getOrCreateChatSession(parsed.data.subjectId, parsed.data.chapterId, parsed.data.lessonId);
  if (!chatSession) return new Response("Not found", { status: 404 });

  const generator =
    parsed.data.action === "send"
      ? sendMessage({
          chatSessionId: chatSession.id,
          chapterId: parsed.data.chapterId,
          lessonId: parsed.data.lessonId,
          userMessage: parsed.data.message,
          signal: request.signal,
        })
      : regenerateLastResponse({
          chatSessionId: chatSession.id,
          chapterId: parsed.data.chapterId,
          lessonId: parsed.data.lessonId,
          signal: request.signal,
        });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of generator) {
          controller.enqueue(encoder.encode(`${JSON.stringify(chunk)}\n`));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
