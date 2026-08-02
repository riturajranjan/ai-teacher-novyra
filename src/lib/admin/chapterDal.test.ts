import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = {
  lesson: { count: vi.fn() },
  chapter: { delete: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { deleteChapter, setChapterStatus } = await import("./chapterDal");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("deleteChapter", () => {
  it("blocks deletion while lessons still exist", async () => {
    prismaMock.lesson.count.mockResolvedValue(2);

    const result = await deleteChapter("ch1");

    expect(result).toEqual({ ok: false, reason: "Delete this chapter's 2 lesson(s) first." });
    expect(prismaMock.chapter.delete).not.toHaveBeenCalled();
  });

  it("deletes once no lessons remain", async () => {
    prismaMock.lesson.count.mockResolvedValue(0);

    const result = await deleteChapter("ch1");

    expect(result).toEqual({ ok: true });
    expect(prismaMock.chapter.delete).toHaveBeenCalledWith({ where: { id: "ch1" } });
  });
});

describe("setChapterStatus", () => {
  it("returns null when the chapter doesn't exist", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue(null);

    const result = await setChapterStatus("missing", "PUBLISHED", "admin-1");

    expect(result).toBeNull();
    expect(prismaMock.chapter.update).not.toHaveBeenCalled();
  });

  it("bumps the version on every status change", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue({ version: 4 });
    prismaMock.chapter.update.mockResolvedValue({ id: "ch1", status: "PUBLISHED", version: 5 });

    await setChapterStatus("ch1", "PUBLISHED", "admin-1");

    expect(prismaMock.chapter.update).toHaveBeenCalledWith({
      where: { id: "ch1" },
      data: { status: "PUBLISHED", version: 5, updatedById: "admin-1" },
    });
  });
});
