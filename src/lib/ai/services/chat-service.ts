import "server-only";

import { getAIProvider } from "../providers/provider";
import { buildFullSystemPrompt } from "../prompts/builder";
import type { AIStreamChunk, ChatRequest, ChatResponse } from "../types";

/** Max time to wait for the *next* chunk, not the whole reply — a provider that stalls mid-stream times out just as surely as one that never starts. */
const CHUNK_TIMEOUT_MS = 45_000;

/**
 * The generic ChatService: the only place that turns a
 * {provider, messages, context} request into a provider call. Builds the
 * system prompt from the ContextBuilder's output via the PromptBuilder, then
 * hands off to whichever AIProvider is selected — no provider-specific
 * branching here or in any caller (API routes, React components).
 *
 * This is deliberately UI- and persistence-agnostic: it knows nothing about
 * chat sessions, database rows, or ownership. app-level orchestration (see
 * ../chatService.ts) wraps this with that plumbing.
 *
 * The timeout below is enforced here rather than inside any provider, so it
 * applies identically regardless of which AIProvider is active — providers
 * only ever need to honor the AbortSignal they're given, never implement
 * their own timeout logic.
 */
export async function* streamChatResponse(request: ChatRequest): AsyncIterable<AIStreamChunk> {
  const provider = getAIProvider(request.provider);
  const systemPrompt = buildFullSystemPrompt(request.context);

  const timeoutController = new AbortController();
  const signal = request.signal
    ? AbortSignal.any([request.signal, timeoutController.signal])
    : timeoutController.signal;

  const iterator = provider.streamChat({ systemPrompt, messages: request.messages, signal })[Symbol.asyncIterator]();

  while (true) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<"timeout">((resolve) => {
      timer = setTimeout(() => resolve("timeout"), CHUNK_TIMEOUT_MS);
    });

    let result: IteratorResult<AIStreamChunk> | "timeout";
    try {
      result = await Promise.race([iterator.next(), timedOut]);
    } finally {
      clearTimeout(timer);
    }

    if (result === "timeout") {
      timeoutController.abort();
      yield { type: "error", error: "The AI provider took too long to respond. Please try again." };
      return;
    }

    if (result.done) return;

    if (result.value.type === "done") {
      yield { ...result.value, provider: provider.name, model: provider.model };
      return;
    }

    yield result.value;
    if (result.value.type === "error") return;
  }
}

/**
 * Non-streaming convenience wrapper: accumulates a full stream into one
 * ChatResponse. For future callers that don't render token-by-token (batch
 * jobs, evaluation scripts) — the real-time chat UI uses streamChatResponse
 * directly instead.
 */
export async function getChatResponse(request: ChatRequest): Promise<ChatResponse> {
  let content = "";

  for await (const chunk of streamChatResponse(request)) {
    if (chunk.type === "text") content += chunk.text;
    if (chunk.type === "error") return { content, finishReason: "error", error: chunk.error };
  }

  return { content, finishReason: "stop" };
}
