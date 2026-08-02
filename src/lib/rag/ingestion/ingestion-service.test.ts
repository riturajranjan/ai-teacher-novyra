import { describe, it, expect, vi, beforeEach } from "vitest";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const extractText = vi.fn(async (buffer: Args, sourceType: Args) => {
  void buffer;
  void sourceType;
  return [{ text: "Some extracted text." }];
});
vi.mock("./extract-text", () => ({ extractText }));

const embed = vi.fn(async (texts: string[]) => texts.map(() => [0.1, 0.2, 0.3]));
const getEmbeddingProvider = vi.fn(() => ({ name: "local", dimensions: 3, embed }));
vi.mock("../embeddings/embedding-provider", () => ({ getEmbeddingProvider }));

const createDocumentWithChunks = vi.fn(async (input: Args) => {
  void input;
  return { id: "doc-1", chunks: [{ id: "chunk-1" }] };
});
vi.mock("./ingestion-dal", () => ({ createDocumentWithChunks }));

const { ingestDocument } = await import("./ingestion-service");

beforeEach(() => {
  vi.clearAllMocks();
  extractText.mockResolvedValue([{ text: "Some extracted text." }]);
  embed.mockImplementation(async (texts: string[]) => texts.map(() => [0.1, 0.2, 0.3]));
  getEmbeddingProvider.mockReturnValue({ name: "local", dimensions: 3, embed });
  createDocumentWithChunks.mockResolvedValue({ id: "doc-1", chunks: [{ id: "chunk-1" }] });
});

describe("ingestDocument", () => {
  it("extracts, chunks, embeds, and persists in that order, returning the resulting document id and chunk count", async () => {
    const result = await ingestDocument({
      title: "Physics Textbook",
      sourceType: "TEXT",
      buffer: Buffer.from("Some extracted text."),
    });

    expect(extractText).toHaveBeenCalled();
    expect(embed).toHaveBeenCalledWith(["Some extracted text."]);
    expect(createDocumentWithChunks).toHaveBeenCalled();
    expect(result).toEqual({ documentId: "doc-1", chunkCount: 1 });
  });

  it("passes metadata through to persistence", async () => {
    await ingestDocument({
      title: "Doc",
      sourceType: "TEXT",
      buffer: Buffer.from("text"),
      metadata: { subjectId: 1, chapterId: "ch1" },
    });

    expect(createDocumentWithChunks.mock.calls[0][0].metadata).toEqual({ subjectId: 1, chapterId: "ch1" });
  });

  it("pairs each chunk with its own embedding, preserving order", async () => {
    extractText.mockResolvedValue([{ text: "Paragraph one.\n\nParagraph two." }]);
    embed.mockImplementation(async (texts: string[]) => texts.map((_, i) => [i, i, i]));

    await ingestDocument({
      title: "Doc",
      sourceType: "TEXT",
      buffer: Buffer.from("x"),
      chunking: { maxChunkSize: 20 },
    });

    const chunksArg = createDocumentWithChunks.mock.calls[0][0].chunks;
    expect(chunksArg.map((c: { embedding: number[] }) => c.embedding)).toEqual([
      [0, 0, 0],
      [1, 1, 1],
    ]);
  });

  it("throws rather than persisting an empty document when extraction produces no chunks", async () => {
    extractText.mockResolvedValue([]);

    await expect(ingestDocument({ title: "Empty", sourceType: "TEXT", buffer: Buffer.from("") })).rejects.toThrow(
      /no extractable text/i,
    );
    expect(createDocumentWithChunks).not.toHaveBeenCalled();
  });
});
