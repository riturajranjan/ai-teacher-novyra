import { describe, expect, it, afterEach, vi } from "vitest";

// Provider abstraction: the factory is the only place that knows which
// concrete provider is active. Swapping providers must never require
// touching ChatService, the API route, or any component.
describe("getAIProvider", () => {
  const originalKey = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = originalKey;
    vi.resetModules();
  });

  it("returns the mock provider when no API key is configured", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    vi.resetModules();

    const { getAIProvider } = await import("./provider");

    expect(getAIProvider().name).toBe("mock");
  });

  it("returns the Anthropic provider when an API key is configured, without changing the caller's contract", async () => {
    process.env.ANTHROPIC_API_KEY = "test-key";
    vi.resetModules();

    const { getAIProvider } = await import("./provider");
    const provider = getAIProvider();

    expect(provider.name).toBe("anthropic");
    expect(typeof provider.streamChat).toBe("function");
  });

  it("never auto-selects openai/gemini from a stray env var — only Anthropic and mock are real", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    process.env.OPENAI_API_KEY = "stray-key";
    vi.resetModules();

    const { getAIProvider } = await import("./provider");
    expect(getAIProvider().name).toBe("mock");

    delete process.env.OPENAI_API_KEY;
  });

  it("does select openai/gemini when explicitly requested by name", async () => {
    vi.resetModules();
    const { getAIProvider } = await import("./provider");

    process.env.OPENAI_API_KEY = "test-key";
    expect(getAIProvider("openai").name).toBe("openai");
    delete process.env.OPENAI_API_KEY;

    process.env.GEMINI_API_KEY = "test-key";
    expect(getAIProvider("gemini").name).toBe("gemini");
    delete process.env.GEMINI_API_KEY;
  });
});
