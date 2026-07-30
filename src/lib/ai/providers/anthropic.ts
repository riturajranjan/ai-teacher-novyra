import Anthropic from "@anthropic-ai/sdk";

import type { AIProvider, AIStreamChunk, StreamChatParams } from "../types";

const MODEL = "claude-opus-5";
const MAX_TOKENS = 4096;

/** Real streaming AI Teacher backed by the Anthropic Messages API. */
export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async *streamChat({ systemPrompt, messages, signal }: StreamChatParams): AsyncIterable<AIStreamChunk> {
    try {
      const stream = this.client.messages.stream(
        {
          model: MODEL,
          max_tokens: MAX_TOKENS,
          system: systemPrompt,
          messages: messages.map((message) => ({ role: message.role, content: message.content })),
        },
        { signal },
      );

      for await (const event of stream) {
        if (signal?.aborted) break;
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          yield { type: "text", text: event.delta.text };
        }
      }
      yield { type: "done" };
    } catch (error) {
      if (signal?.aborted) {
        yield { type: "done" };
        return;
      }
      yield {
        type: "error",
        error: error instanceof Error ? error.message : "AI Teacher is unavailable right now.",
      };
    }
  }
}
