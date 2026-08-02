import { describe, it, expect, vi, beforeEach } from "vitest";

const prismaMock = {
  chapter: { count: vi.fn() },
  boardClassSubject: { count: vi.fn(), deleteMany: vi.fn() },
  userSubject: { count: vi.fn() },
  subject: { delete: vi.fn() },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { deleteSubject } = await import("./subjectDal");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("deleteSubject", () => {
  it("blocks deletion while chapters still exist", async () => {
    prismaMock.chapter.count.mockResolvedValue(3);

    const result = await deleteSubject(1);

    expect(result).toEqual({ ok: false, reason: "Delete this subject's 3 chapter(s) first." });
    expect(prismaMock.subject.delete).not.toHaveBeenCalled();
  });

  it("blocks deletion while a student has this subject selected in onboarding, even with zero chapters", async () => {
    prismaMock.chapter.count.mockResolvedValue(0);
    prismaMock.boardClassSubject.count.mockResolvedValue(0);
    prismaMock.userSubject.count.mockResolvedValue(1);

    const result = await deleteSubject(1);

    expect(result).toEqual({
      ok: false,
      reason: "Students have this subject selected in their onboarding profile; it can't be deleted.",
    });
    expect(prismaMock.subject.delete).not.toHaveBeenCalled();
  });

  it("cleans up board/class catalog links and deletes when nothing student-owned references it", async () => {
    prismaMock.chapter.count.mockResolvedValue(0);
    prismaMock.boardClassSubject.count.mockResolvedValue(4);
    prismaMock.userSubject.count.mockResolvedValue(0);

    const result = await deleteSubject(1);

    expect(prismaMock.boardClassSubject.deleteMany).toHaveBeenCalledWith({ where: { subjectId: 1 } });
    expect(prismaMock.subject.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    expect(result).toEqual({ ok: true });
  });
});
