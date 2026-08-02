import type { AIProvider, AIStreamChunk, StreamChatParams } from "../types";

/**
 * Deterministic, no-network provider — the default when no real provider key
 * is set, so local dev and tests never require a real credential. Echoes
 * back an acknowledgement referencing the last user message, streamed word
 * by word to exercise the same chunked-rendering path a real provider uses.
 */
export class MockAIProvider implements AIProvider {
  readonly name = "mock";
  readonly model = "mock";

  async *streamChat({ messages, signal }: StreamChatParams): AsyncIterable<AIStreamChunk> {
    const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
    const reply = lastUserMessage
      ? `(mock AI Teacher) You asked: "${lastUserMessage.content}". Configure ANTHROPIC_API_KEY for a real answer.`
      : "(mock AI Teacher) Hello! Configure ANTHROPIC_API_KEY for a real answer.";

    for (const word of reply.split(" ")) {
      if (signal?.aborted) return;
      yield { type: "text", text: `${word} ` };
    }
    yield { type: "done" };
  }
}
