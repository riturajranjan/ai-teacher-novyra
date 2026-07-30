import { describe, it, expect, afterEach, vi } from "vitest";

describe("getEmbeddingProvider", () => {
  const originalOpenAI = process.env.OPENAI_API_KEY;
  const originalVoyage = process.env.VOYAGE_API_KEY;
  const originalGemini = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalOpenAI === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalOpenAI;
    if (originalVoyage === undefined) delete process.env.VOYAGE_API_KEY;
    else process.env.VOYAGE_API_KEY = originalVoyage;
    if (originalGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGemini;
    vi.resetModules();
  });

  it("defaults to the local provider when no provider is requested", async () => {
    vi.resetModules();
    const { getEmbeddingProvider } = await import("./embedding-provider");
    expect(getEmbeddingProvider().name).toBe("local");
  });

  it("never auto-selects openai/voyage/gemini — only explicit requests reach them", async () => {
    delete process.env.OPENAI_API_KEY;
    process.env.VOYAGE_API_KEY = "stray-key";
    vi.resetModules();

    const { getEmbeddingProvider } = await import("./embedding-provider");
    expect(getEmbeddingProvider().name).toBe("local");
  });

  it("selects openai/voyage/gemini when explicitly requested and a key is configured", async () => {
    vi.resetModules();
    const { getEmbeddingProvider } = await import("./embedding-provider");

    process.env.OPENAI_API_KEY = "test-key";
    expect(getEmbeddingProvider("openai").name).toBe("openai");

    process.env.VOYAGE_API_KEY = "test-key";
    expect(getEmbeddingProvider("voyage").name).toBe("voyage");

    process.env.GEMINI_API_KEY = "test-key";
    expect(getEmbeddingProvider("gemini").name).toBe("gemini");
  });

  it("falls back to local when the explicitly requested provider has no configured key", async () => {
    delete process.env.OPENAI_API_KEY;
    vi.resetModules();

    const { getEmbeddingProvider } = await import("./embedding-provider");
    expect(getEmbeddingProvider("openai").name).toBe("local");
  });
});
