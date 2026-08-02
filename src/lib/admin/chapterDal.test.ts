import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = {
  lesson: { count: vi.fn() },
  chapter: { findUnique: vi.fn(), update: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { deleteChapter, restoreChapter, setChapterStatus } = await import("./chapterDal");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("deleteChapter (soft delete)", () => {
  it("returns null when the chapter doesn't exist", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue(null);

    const result = await deleteChapter("missing", "admin-1");

    expect(result).toBeNull();
    expect(prismaMock.chapter.update).not.toHaveBeenCalled();
  });

  it("stamps deletedAt and bumps version rather than removing the row", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue({ version: 1 });
    prismaMock.chapter.update.mockResolvedValue({ id: "ch1", version: 2, deletedAt: new Date() });

    await deleteChapter("ch1", "admin-1");

    expect(prismaMock.chapter.update).toHaveBeenCalledWith({
      where: { id: "ch1" },
      data: { deletedAt: expect.any(Date), version: 2, updatedById: "admin-1" },
    });
  });

  it("does not require lessons to be empty first — soft delete never cascades", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue({ version: 1 });
    prismaMock.chapter.update.mockResolvedValue({ id: "ch1", version: 2 });

    const result = await deleteChapter("ch1", "admin-1");

    expect(result).not.toBeNull();
    expect(prismaMock.lesson.count).not.toHaveBeenCalled();
  });
});

describe("restoreChapter", () => {
  it("returns null when the chapter doesn't exist", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue(null);

    const result = await restoreChapter("missing", "admin-1");

    expect(result).toBeNull();
    expect(prismaMock.chapter.update).not.toHaveBeenCalled();
  });

  it("clears deletedAt and bumps version", async () => {
    prismaMock.chapter.findUnique.mockResolvedValue({ version: 2 });
    prismaMock.chapter.update.mockResolvedValue({ id: "ch1", version: 3, deletedAt: null });

    await restoreChapter("ch1", "admin-1");

    expect(prismaMock.chapter.update).toHaveBeenCalledWith({
      where: { id: "ch1" },
      data: { deletedAt: null, version: 3, updatedById: "admin-1" },
    });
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
