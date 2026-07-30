import { describe, it, expect, afterEach, vi } from "vitest";

describe("getVectorStore", () => {
  const originalPinecone = process.env.PINECONE_API_KEY;
  const originalQdrant = process.env.QDRANT_URL;

  afterEach(() => {
    if (originalPinecone === undefined) delete process.env.PINECONE_API_KEY;
    else process.env.PINECONE_API_KEY = originalPinecone;
    if (originalQdrant === undefined) delete process.env.QDRANT_URL;
    else process.env.QDRANT_URL = originalQdrant;
    vi.resetModules();
  });

  it("defaults to the prisma-backed vector store", async () => {
    vi.resetModules();
    const { getVectorStore } = await import("./vector-store");
    expect(getVectorStore().name).toBe("prisma");
  });

  it("never auto-selects pinecone/qdrant from a stray env var", async () => {
    process.env.PINECONE_API_KEY = "stray-key";
    vi.resetModules();
    const { getVectorStore } = await import("./vector-store");
    expect(getVectorStore().name).toBe("prisma");
  });

  it("selects pinecone/qdrant when explicitly requested and configured", async () => {
    vi.resetModules();
    const { getVectorStore } = await import("./vector-store");

    process.env.PINECONE_API_KEY = "test-key";
    expect(getVectorStore("pinecone").name).toBe("pinecone");

    process.env.QDRANT_URL = "http://localhost:6333";
    expect(getVectorStore("qdrant").name).toBe("qdrant");
  });

  it("falls back to prisma when the explicitly requested backend has no configuration", async () => {
    delete process.env.PINECONE_API_KEY;
    vi.resetModules();
    const { getVectorStore } = await import("./vector-store");
    expect(getVectorStore("pinecone").name).toBe("prisma");
  });
});
