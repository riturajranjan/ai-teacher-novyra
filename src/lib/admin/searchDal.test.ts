import { describe, it, expect, vi, beforeEach } from "vitest";

interface SearchRow {
  id: number | string;
  title: string;
}

type FindManyArgs = { where: { OR: { title: { search: string } }[] } };

function findManyMock() {
  return vi.fn<(args: FindManyArgs) => Promise<SearchRow[]>>(async () => []);
}

const prismaMock = {
  subject: { findMany: findManyMock() },
  chapter: { findMany: findManyMock() },
  lesson: { findMany: findManyMock() },
  quiz: { findMany: findManyMock() },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { searchContent } = await import("./searchDal");

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.subject.findMany.mockResolvedValue([]);
  prismaMock.chapter.findMany.mockResolvedValue([]);
  prismaMock.lesson.findMany.mockResolvedValue([]);
  prismaMock.quiz.findMany.mockResolvedValue([]);
});

describe("searchContent", () => {
  it("returns no results and never queries for an empty/whitespace-only query", async () => {
    const results = await searchContent("   ");

    expect(results).toEqual([]);
    expect(prismaMock.subject.findMany).not.toHaveBeenCalled();
  });

  it("builds a prefix-match tsquery from multiple words, stripping punctuation", async () => {
    await searchContent("newton's laws!");

    const call = prismaMock.subject.findMany.mock.calls[0]?.[0];
    expect(call?.where.OR[0].title.search).toBe("newtons:* & laws:*");
  });

  it("merges results from every entity type with their type tag and admin edit href", async () => {
    prismaMock.subject.findMany.mockResolvedValue([{ id: 1, title: "Physics" }]);
    prismaMock.chapter.findMany.mockResolvedValue([{ id: "ch1", title: "Motion" }]);

    const results = await searchContent("motion");

    expect(results).toEqual([
      { type: "subject", id: "1", title: "Physics", href: "/admin/subjects/1/edit" },
      { type: "chapter", id: "ch1", title: "Motion", href: "/admin/chapters/ch1/edit" },
    ]);
  });
});
