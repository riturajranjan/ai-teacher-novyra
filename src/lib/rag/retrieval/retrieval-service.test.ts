import { describe, it, expect, vi, beforeEach } from "vitest";

const getCurrentUser = vi.fn(async () => ({ id: "user-a" }) as { id: string } | null);
const getOnboardingProfile = vi.fn(async () => null as unknown);
const getLessonDetail = vi.fn(async (chapterId: string, lessonId: string) => {
  void chapterId;
  void lessonId;
  return null as unknown;
});
vi.mock("@/lib/dal", () => ({ getCurrentUser, getOnboardingProfile, getLessonDetail }));

const embed = vi.fn(async (texts: string[]) => texts.map(() => [1, 0, 0]));
const getEmbeddingProvider = vi.fn(() => ({ name: "local", dimensions: 3, embed }));
vi.mock("../embeddings/embedding-provider", () => ({ getEmbeddingProvider }));

const search = vi.fn(async () => [] as unknown[]);
const getVectorStore = vi.fn(() => ({ name: "prisma", search }));
vi.mock("../vector-store/vector-store", () => ({ getVectorStore }));

const { retrieveRelevantChunks, retrieveForUser } = await import("./retrieval-service");

const validProfile = { board: { id: "cbse", title: "CBSE" }, schoolClass: { id: 10, title: "Class 10" } };
const validLesson = { id: "l1", chapter: { id: "ch1", subject: { id: 1, title: "Physics" } } };

const searchResult = {
  chunkId: "chunk-1",
  documentId: "doc-1",
  content: "an object at rest stays at rest",
  score: 0.9,
  metadata: { source: "Physics Textbook", pageNumber: 3 },
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "user-a" });
  getOnboardingProfile.mockResolvedValue(validProfile);
  getLessonDetail.mockResolvedValue(validLesson);
  embed.mockResolvedValue([[1, 0, 0]]);
  getEmbeddingProvider.mockReturnValue({ name: "local", dimensions: 3, embed });
  search.mockResolvedValue([searchResult]);
  getVectorStore.mockReturnValue({ name: "prisma", search });
});

describe("retrieveRelevantChunks", () => {
  it("embeds the question and passes the resulting vector to the vector store", async () => {
    await retrieveRelevantChunks({ question: "what is inertia?", subjectId: 1 });

    expect(embed).toHaveBeenCalledWith(["what is inertia?"]);
    expect(search).toHaveBeenCalledWith([1, 0, 0], { subjectId: 1 }, 5);
  });

  it("passes topK through when provided, defaulting to 5 otherwise", async () => {
    await retrieveRelevantChunks({ question: "q", topK: 10 });
    expect(search).toHaveBeenCalledWith([1, 0, 0], {}, 10);
  });

  it("maps vector store results to RetrievedChunk with a citation", async () => {
    const results = await retrieveRelevantChunks({ question: "q" });

    expect(results).toEqual([
      {
        content: "an object at rest stays at rest",
        score: 0.9,
        citation: { documentId: "doc-1", chunkId: "chunk-1", source: "Physics Textbook", pageNumber: 3 },
      },
    ]);
  });
});

describe("retrieveForUser (authorization)", () => {
  it("returns an empty result for an unauthenticated user, never calling the vector store", async () => {
    getCurrentUser.mockResolvedValue(null);
    const results = await retrieveForUser({ chapterId: "ch1", lessonId: "l1", question: "q" });

    expect(results).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });

  it("returns an empty result when onboarding is incomplete", async () => {
    getOnboardingProfile.mockResolvedValue(null);
    const results = await retrieveForUser({ chapterId: "ch1", lessonId: "l1", question: "q" });

    expect(results).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });

  it("returns an empty result for a lesson the user can't access", async () => {
    getLessonDetail.mockResolvedValue(null);
    const results = await retrieveForUser({ chapterId: "ch1", lessonId: "l1", question: "q" });

    expect(results).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });

  it("derives the filter from the verified profile/lesson — never from caller input", async () => {
    await retrieveForUser({ chapterId: "ch1", lessonId: "l1", question: "what is inertia?" });

    expect(search).toHaveBeenCalledWith(
      [1, 0, 0],
      { boardId: "cbse", classId: 10, subjectId: 1, chapterId: "ch1", lessonId: "l1" },
      5,
    );
  });
});
