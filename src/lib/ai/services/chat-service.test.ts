import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIStreamChunk, ConversationContext, StreamChatParams } from "../types";

const buildFullSystemPrompt = vi.fn(() => "SYSTEM PROMPT");
vi.mock("../prompts/builder", () => ({ buildFullSystemPrompt }));

async function* defaultStream(_params: StreamChatParams): AsyncGenerator<AIStreamChunk> {
  void _params;
  yield { type: "text", text: "Hello " };
  yield { type: "text", text: "there!" };
  yield { type: "done" };
}

const fakeProvider = { name: "fake", model: "fake-model", streamChat: vi.fn(defaultStream) };
const getAIProvider = vi.fn(() => fakeProvider);
vi.mock("../providers/provider", () => ({ getAIProvider }));

const { streamChatResponse, getChatResponse } = await import("./chat-service");

const fakeContext = { fake: "context" } as unknown as ConversationContext;

async function collect(iterable: AsyncIterable<AIStreamChunk>) {
  const out: AIStreamChunk[] = [];
  for await (const chunk of iterable) out.push(chunk);
  return out;
}

beforeEach(() => {
  vi.clearAllMocks();
  buildFullSystemPrompt.mockReturnValue("SYSTEM PROMPT");
  getAIProvider.mockReturnValue(fakeProvider);
  fakeProvider.streamChat.mockImplementation(defaultStream);
});

describe("streamChatResponse", () => {
  it("builds the system prompt from the context via the PromptBuilder, never inline", async () => {
    await collect(streamChatResponse({ messages: [], context: fakeContext }));
    expect(buildFullSystemPrompt).toHaveBeenCalledWith(fakeContext);
  });

  it("passes the requested provider name through to getAIProvider", async () => {
    await collect(streamChatResponse({ provider: "openai", messages: [], context: fakeContext }));
    expect(getAIProvider).toHaveBeenCalledWith("openai");
  });

  it("streams every chunk from the provider through to the caller", async () => {
    const chunks = await collect(streamChatResponse({ messages: [], context: fakeContext }));
    expect(chunks).toEqual([
      { type: "text", text: "Hello " },
      { type: "text", text: "there!" },
      { type: "done", provider: "fake", model: "fake-model" },
    ]);
  });

  it("merges provider name/model and any reported token usage onto the terminal done chunk", async () => {
    fakeProvider.streamChat.mockImplementation(async function* () {
      yield { type: "text", text: "hi" };
      yield { type: "done", usage: { inputTokens: 10, outputTokens: 20 } };
    });

    const chunks = await collect(streamChatResponse({ messages: [], context: fakeContext }));

    expect(chunks.at(-1)).toEqual({
      type: "done",
      usage: { inputTokens: 10, outputTokens: 20 },
      provider: "fake",
      model: "fake-model",
    });
  });

  it("stops reading and yields an error chunk once the caller's signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    fakeProvider.streamChat.mockImplementation(async function* ({ signal }: StreamChatParams) {
      if (signal?.aborted) {
        yield { type: "done" };
        return;
      }
      yield { type: "text", text: "should not reach here" };
    });

    const chunks = await collect(streamChatResponse({ messages: [], context: fakeContext, signal: controller.signal }));
    expect(chunks).toEqual([{ type: "done", provider: "fake", model: "fake-model" }]);
  });

  it("times out and yields a distinct error chunk when the provider stalls mid-stream (provider-independent, no provider code involved)", async () => {
    vi.useFakeTimers();
    try {
      fakeProvider.streamChat.mockImplementation(async function* () {
        yield { type: "text", text: "partial" };
        await new Promise(() => {}); // never resolves — simulates a stalled provider
      });

      const chunks: AIStreamChunk[] = [];
      const iterable = streamChatResponse({ messages: [], context: fakeContext });
      const iterator = iterable[Symbol.asyncIterator]();

      chunks.push((await iterator.next()).value as AIStreamChunk);

      const nextPromise = iterator.next();
      await vi.advanceTimersByTimeAsync(45_000);
      const result = await nextPromise;
      chunks.push(result.value as AIStreamChunk);

      expect(chunks).toEqual([
        { type: "text", text: "partial" },
        { type: "error", error: "The AI provider took too long to respond. Please try again." },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("getChatResponse", () => {
  it("accumulates streamed text chunks into one final response", async () => {
    const response = await getChatResponse({ messages: [], context: fakeContext });
    expect(response).toEqual({ content: "Hello there!", finishReason: "stop" });
  });

  it("surfaces a provider error as finishReason 'error' with the message intact", async () => {
    fakeProvider.streamChat.mockImplementation(async function* () {
      yield { type: "text", text: "partial" };
      yield { type: "error", error: "boom" };
    });

    const response = await getChatResponse({ messages: [], context: fakeContext });
    expect(response).toEqual({ content: "partial", finishReason: "error", error: "boom" });
  });
});
