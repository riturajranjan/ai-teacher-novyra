import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIStreamChunk } from "./types";

const buildConversationContext = vi.fn(async (chapterId: string, lessonId: string) => {
  void chapterId;
  void lessonId;
  return { fake: "context" } as unknown;
});
vi.mock("./context/context-builder", () => ({ buildConversationContext }));

async function* defaultStream(): AsyncGenerator<AIStreamChunk> {
  yield { type: "text", text: "Hello " };
  yield { type: "text", text: "there!" };
  yield { type: "done" };
}

const streamChatResponse = vi.fn(defaultStream);
vi.mock("./services/chat-service", () => ({ streamChatResponse }));

const getChatMessages = vi.fn(async () => [] as { role: "USER" | "ASSISTANT"; content: string }[]);
const persistMessage = vi.fn(async () => ({ id: "msg-1" }));
const deleteTrailingAssistantMessages = vi.fn(async () => undefined);
const recordAiUsage = vi.fn(async () => undefined);
vi.mock("./chatDal", () => ({ getChatMessages, persistMessage, deleteTrailingAssistantMessages, recordAiUsage }));

const { sendMessage, regenerateLastResponse } = await import("./chatService");

async function collect(iterable: AsyncIterable<AIStreamChunk>) {
  const out: AIStreamChunk[] = [];
  for await (const chunk of iterable) out.push(chunk);
  return out;
}

beforeEach(() => {
  vi.clearAllMocks();
  buildConversationContext.mockResolvedValue({ fake: "context" });
  getChatMessages.mockResolvedValue([]);
  persistMessage.mockResolvedValue({ id: "msg-1" });
  deleteTrailingAssistantMessages.mockResolvedValue(undefined);
  recordAiUsage.mockResolvedValue(undefined);
  streamChatResponse.mockImplementation(defaultStream);
});

describe("sendMessage", () => {
  it("persists the user message before calling the provider (message persistence)", async () => {
    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));
    expect(persistMessage).toHaveBeenCalledWith("s1", "USER", "Hi");
  });

  it("streams every chunk from the provider through to the caller (provider abstraction)", async () => {
    const chunks = await collect(
      sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }),
    );
    expect(chunks).toEqual([{ type: "text", text: "Hello " }, { type: "text", text: "there!" }, { type: "done" }]);
  });

  it("persists the full accumulated assistant reply once streaming ends", async () => {
    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));
    expect(persistMessage).toHaveBeenCalledWith("s1", "ASSISTANT", "Hello there!");
  });

  it("persists a partial reply rather than discarding it when generation stops early", async () => {
    streamChatResponse.mockImplementation(async function* () {
      yield { type: "text", text: "Partial" };
    });

    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));

    expect(persistMessage).toHaveBeenCalledWith("s1", "ASSISTANT", "Partial");
  });

  it("yields an error and never calls the ChatService when context building fails (authorization)", async () => {
    buildConversationContext.mockResolvedValue(null);

    const chunks = await collect(
      sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }),
    );

    expect(chunks).toEqual([{ type: "error", error: "This lesson isn't available." }]);
    expect(streamChatResponse).not.toHaveBeenCalled();
  });

  it("passes the ContextBuilder output straight to the ChatService — never rebuilds a prompt inline", async () => {
    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));
    expect(streamChatResponse).toHaveBeenCalledWith(expect.objectContaining({ context: { fake: "context" } }));
  });

  it("records token usage against the session when the done chunk reports it", async () => {
    streamChatResponse.mockImplementation(async function* () {
      yield { type: "text", text: "Hi" };
      yield { type: "done", usage: { inputTokens: 5, outputTokens: 7 }, provider: "anthropic", model: "claude-opus-5" };
    });

    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));

    expect(recordAiUsage).toHaveBeenCalledWith("s1", {
      provider: "anthropic",
      model: "claude-opus-5",
      inputTokens: 5,
      outputTokens: 7,
    });
  });

  it("never records usage when the done chunk carries no usage (mock/stub providers)", async () => {
    await collect(sendMessage({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1", userMessage: "Hi" }));
    expect(recordAiUsage).not.toHaveBeenCalled();
  });
});

describe("regenerateLastResponse", () => {
  it("deletes the trailing assistant message before generating a new one", async () => {
    await collect(regenerateLastResponse({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1" }));
    expect(deleteTrailingAssistantMessages).toHaveBeenCalledWith("s1");
  });

  it("never persists a new user message — only sendMessage does that", async () => {
    await collect(regenerateLastResponse({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1" }));
    expect(persistMessage).not.toHaveBeenCalledWith("s1", "USER", expect.anything());
  });

  it("streams a fresh reply the same way sendMessage does (session creation reuse)", async () => {
    const chunks = await collect(regenerateLastResponse({ chatSessionId: "s1", chapterId: "ch1", lessonId: "l1" }));
    expect(chunks).toEqual([{ type: "text", text: "Hello " }, { type: "text", text: "there!" }, { type: "done" }]);
  });
});
