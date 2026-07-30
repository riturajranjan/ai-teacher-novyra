import { describe, it, expect, vi, beforeEach } from "vitest";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  document: {
    create: vi.fn(async (args: Args) => (void args, { id: "doc-1", chunks: [] })),
  },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { createDocumentWithChunks } = await import("./ingestion-dal");

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.document.create.mockResolvedValue({ id: "doc-1", chunks: [] });
});

describe("createDocumentWithChunks", () => {
  it("creates the document with its chunks in one nested write", async () => {
    await createDocumentWithChunks({
      title: "Physics Textbook",
      sourceType: "PDF",
      metadata: { subjectId: 1, chapterId: "ch1" },
      chunks: [
        { content: "chunk one", pageNumber: 1, embedding: [0.1, 0.2] },
        { content: "chunk two", pageNumber: 2, embedding: [0.3, 0.4] },
      ],
    });

    expect(prismaMock.document.create).toHaveBeenCalledWith({
      data: {
        title: "Physics Textbook",
        sourceType: "PDF",
        boardId: undefined,
        classId: undefined,
        subjectId: 1,
        chapterId: "ch1",
        lessonId: undefined,
        chunks: {
          create: [
            {
              chunkIndex: 0,
              content: "chunk one",
              source: "Physics Textbook",
              pageNumber: 1,
              boardId: undefined,
              classId: undefined,
              subjectId: 1,
              chapterId: "ch1",
              lessonId: undefined,
              embedding: [0.1, 0.2],
            },
            {
              chunkIndex: 1,
              content: "chunk two",
              source: "Physics Textbook",
              pageNumber: 2,
              boardId: undefined,
              classId: undefined,
              subjectId: 1,
              chapterId: "ch1",
              lessonId: undefined,
              embedding: [0.3, 0.4],
            },
          ],
        },
      },
      include: { chunks: true },
    });
  });

  it("stamps each chunk's source with the document's title so citations are self-describing", async () => {
    await createDocumentWithChunks({
      title: "NCERT Chemistry",
      sourceType: "MARKDOWN",
      chunks: [{ content: "chunk", embedding: [0.1] }],
    });

    const call = prismaMock.document.create.mock.calls[0][0];
    expect(call.data.chunks.create[0].source).toBe("NCERT Chemistry");
  });

  it("assigns chunkIndex sequentially in input order", async () => {
    await createDocumentWithChunks({
      title: "Doc",
      sourceType: "TEXT",
      chunks: [
        { content: "a", embedding: [0] },
        { content: "b", embedding: [0] },
        { content: "c", embedding: [0] },
      ],
    });

    const call = prismaMock.document.create.mock.calls[0][0];
    expect(call.data.chunks.create.map((c: { chunkIndex: number }) => c.chunkIndex)).toEqual([0, 1, 2]);
  });
});
