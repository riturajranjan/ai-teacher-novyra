import type { AIProvider, AIStreamChunk, StreamChatParams } from "../types";

/**
 * Structural placeholder only — satisfies the AIProvider contract so the rest
 * of the architecture (ChatService, prompt builder, context builder) never
 * needs to change when this becomes real. No `openai` SDK call is wired up
 * yet; only reachable via an explicit getAIProvider("openai") request, never
 * via env-var auto-detection.
 */
export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  readonly model = "not-implemented";

  constructor(private readonly apiKey: string) {}

  async *streamChat(params: StreamChatParams): AsyncIterable<AIStreamChunk> {
    void this.apiKey;
    void params;
    yield { type: "error", error: "OpenAI provider is not implemented yet." };
  }
}
