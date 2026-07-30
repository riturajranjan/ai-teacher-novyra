import { describe, it, expect, vi, beforeEach } from "vitest";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  documentChunk: {
    findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])),
  },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { PrismaVectorStore } = await import("./prisma-vector-store");

const chunkA = {
  id: "chunk-a",
  documentId: "doc-1",
  content: "Newton's first law",
  source: "Physics Textbook",
  pageNumber: 5,
  embedding: [1, 0, 0],
  boardId: "cbse",
  classId: 10,
  subjectId: 1,
  chapterId: "ch1",
  lessonId: "l1",
};
const chunkB = {
  ...chunkA,
  id: "chunk-b",
  content: "unrelated content",
  embedding: [0, 1, 0],
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.documentChunk.findMany.mockResolvedValue([chunkA, chunkB]);
});

describe("PrismaVectorStore", () => {
  it("scopes the query with a where clause built from the filter — only defined fields included", async () => {
    const store = new PrismaVectorStore();
    await store.search([1, 0, 0], { subjectId: 1, chapterId: "ch1" }, 5);

    expect(prismaMock.documentChunk.findMany.mock.calls[0][0].where).toEqual({ subjectId: 1, chapterId: "ch1" });
  });

  it("ranks results by cosine similarity to the query embedding, most similar first", async () => {
    const store = new PrismaVectorStore();
    const results = await store.search([1, 0, 0], {}, 5);

    expect(results[0].chunkId).toBe("chunk-a");
    expect(results[0].score).toBeCloseTo(1);
    expect(results[1].chunkId).toBe("chunk-b");
    expect(results[1].score).toBeCloseTo(0);
  });

  it("truncates to topK", async () => {
    const store = new PrismaVectorStore();
    const results = await store.search([1, 0, 0], {}, 1);

    expect(results).toHaveLength(1);
    expect(results[0].chunkId).toBe("chunk-a");
  });

  it("maps metadata onto each result, including source and page number for citations", async () => {
    const store = new PrismaVectorStore();
    const [result] = await store.search([1, 0, 0], {}, 1);

    expect(result.metadata).toEqual({
      source: "Physics Textbook",
      pageNumber: 5,
      boardId: "cbse",
      classId: 10,
      subjectId: 1,
      chapterId: "ch1",
      lessonId: "l1",
    });
  });
});
