import type { AIProvider, AIStreamChunk, StreamChatParams } from "../types";

/**
 * Structural placeholder only — satisfies the AIProvider contract so the rest
 * of the architecture (ChatService, prompt builder, context builder) never
 * needs to change when this becomes real. No `gemini` SDK call is wired up
 * yet; only reachable via an explicit getAIProvider("gemini") request, never
 * via env-var auto-detection.
 */
export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  readonly model = "not-implemented";

  constructor(private readonly apiKey: string) {}

  async *streamChat(params: StreamChatParams): AsyncIterable<AIStreamChunk> {
    void this.apiKey;
    void params;
    yield { type: "error", error: "Gemini provider is not implemented yet." };
  }
}
