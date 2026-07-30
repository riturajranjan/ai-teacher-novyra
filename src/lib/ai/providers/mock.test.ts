import { describe, expect, it } from "vitest";

import { MockAIProvider } from "./mock";

describe("MockAIProvider", () => {
  it("streams text chunks referencing the last user message, then signals done", async () => {
    const provider = new MockAIProvider();
    const chunks = [];
    for await (const chunk of provider.streamChat({
      systemPrompt: "irrelevant",
      messages: [{ role: "user", content: "What is inertia?" }],
    })) {
      chunks.push(chunk);
    }

    const text = chunks
      .filter((chunk) => chunk.type === "text")
      .map((chunk) => (chunk as { text: string }).text)
      .join("");
    expect(text).toContain("What is inertia?");
    expect(chunks[chunks.length - 1]).toEqual({ type: "done" });
  });

  it("greets honestly when there is no prior user message", async () => {
    const provider = new MockAIProvider();
    const chunks = [];
    for await (const chunk of provider.streamChat({ systemPrompt: "irrelevant", messages: [] })) {
      chunks.push(chunk);
    }

    const text = chunks
      .filter((chunk) => chunk.type === "text")
      .map((chunk) => (chunk as { text: string }).text)
      .join("");
    expect(text).toContain("Hello");
  });

  it("stops yielding immediately once the abort signal is already set", async () => {
    const provider = new MockAIProvider();
    const controller = new AbortController();
    controller.abort();

    const chunks = [];
    for await (const chunk of provider.streamChat({
      systemPrompt: "irrelevant",
      messages: [{ role: "user", content: "Hi" }],
      signal: controller.signal,
    })) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([]);
  });
});
