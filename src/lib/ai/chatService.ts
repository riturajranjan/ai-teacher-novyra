import "server-only";

import { buildConversationContext } from "./context/context-builder";
import { streamChatResponse } from "./services/chat-service";
import { getChatMessages, persistMessage, deleteTrailingAssistantMessages, recordAiUsage } from "./chatDal";
import type { ChatMessage, AIStreamChunk } from "./types";

interface ChatTurnParams {
  chatSessionId: string;
  chapterId: string;
  lessonId: string;
  signal?: AbortSignal;
}

async function loadHistory(chatSessionId: string): Promise<ChatMessage[]> {
  const messages = await getChatMessages(chatSessionId);
  return messages.map((message) => ({
    role: message.role === "USER" ? "user" : "assistant",
    content: message.content,
  }));
}

async function* streamAndPersist(
  chatSessionId: string,
  history: ChatMessage[],
  context: Parameters<typeof streamChatResponse>[0]["context"],
  signal?: AbortSignal,
): AsyncIterable<AIStreamChunk> {
  let accumulated = "";

  for await (const chunk of streamChatResponse({ messages: history, context, signal })) {
    if (chunk.type === "text") accumulated += chunk.text;
    yield chunk;
    if (chunk.type === "error") return;

    if (chunk.type === "done" && chunk.usage && chunk.provider && chunk.model) {
      await recordAiUsage(chatSessionId, {
        provider: chunk.provider,
        model: chunk.model,
        inputTokens: chunk.usage.inputTokens,
        outputTokens: chunk.usage.outputTokens,
      });
    }
  }

  // Persist whatever was generated even if generation was stopped early —
  // a partial answer is real and worth keeping, never discarded.
  if (accumulated.trim().length > 0) {
    await persistMessage(chatSessionId, "ASSISTANT", accumulated);
  }
}

/**
 * App-level orchestration for one real chat turn: persists the student's
 * question, builds the ContextBuilder output, delegates the actual
 * provider call to the generic ChatService (services/chat-service.ts), and
 * persists the assistant's full answer once streaming ends (or on partial
 * stop). This is the only place that composes those pieces — neither the
 * API route nor any component builds a prompt, assembles context, or calls
 * a provider directly.
 */
export async function* sendMessage(params: ChatTurnParams & { userMessage: string }): AsyncIterable<AIStreamChunk> {
  const { chatSessionId, chapterId, lessonId, userMessage, signal } = params;

  await persistMessage(chatSessionId, "USER", userMessage);

  const context = await buildConversationContext(chapterId, lessonId);
  if (!context) {
    yield { type: "error", error: "This lesson isn't available." };
    return;
  }

  const history = await loadHistory(chatSessionId);
  yield* streamAndPersist(chatSessionId, history, context, signal);
}

/** Backs both "Retry" (no assistant reply exists yet) and "Regenerate" (replace the existing one) — both reduce to "produce a fresh assistant reply to the last user message." */
export async function* regenerateLastResponse(params: ChatTurnParams): AsyncIterable<AIStreamChunk> {
  const { chatSessionId, chapterId, lessonId, signal } = params;

  await deleteTrailingAssistantMessages(chatSessionId);

  const context = await buildConversationContext(chapterId, lessonId);
  if (!context) {
    yield { type: "error", error: "This lesson isn't available." };
    return;
  }

  const history = await loadHistory(chatSessionId);
  yield* streamAndPersist(chatSessionId, history, context, signal);
}
