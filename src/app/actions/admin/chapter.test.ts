import { describe, it, expect, vi, beforeEach } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const createChapter = vi.fn();
const updateChapter = vi.fn();
const deleteChapter = vi.fn();
const restoreChapter = vi.fn();
const setChapterStatus = vi.fn();
vi.mock("@/lib/admin/chapterDal", () => ({
  createChapter,
  updateChapter,
  deleteChapter,
  restoreChapter,
  setChapterStatus,
}));

const { createChapterAction, setChapterStatusAction, deleteChapterAction, restoreChapterAction } =
  await import("./chapter");

const admin = { id: "admin-1", role: "CONTENT_ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue(admin);
});

describe("createChapterAction", () => {
  it("rejects missing required fields without touching the DAL", async () => {
    const result = await createChapterAction({ id: "", subjectId: 1, title: "", description: "", order: 0 });

    expect(result?.error).toBeTruthy();
    expect(createChapter).not.toHaveBeenCalled();
  });
});

describe("setChapterStatusAction", () => {
  it("rejects an invalid status value", async () => {
    const result = await setChapterStatusAction("ch1", { status: "ARCHIVED" });

    expect(result?.error).toBeTruthy();
    expect(setChapterStatus).not.toHaveBeenCalled();
  });

  it("publishes a chapter, stamping the acting admin and bumping version via the DAL", async () => {
    setChapterStatus.mockResolvedValue({ id: "ch1", status: "PUBLISHED", version: 2 });

    const result = await setChapterStatusAction("ch1", { status: "PUBLISHED" });

    expect(result).toEqual({ success: true });
    expect(setChapterStatus).toHaveBeenCalledWith("ch1", "PUBLISHED", "admin-1");
  });

  it("unpublishes a chapter back to draft", async () => {
    setChapterStatus.mockResolvedValue({ id: "ch1", status: "PLACEHOLDER" });

    const result = await setChapterStatusAction("ch1", { status: "PLACEHOLDER" });

    expect(result).toEqual({ success: true });
    expect(setChapterStatus).toHaveBeenCalledWith("ch1", "PLACEHOLDER", "admin-1");
  });

  it("returns an error when the chapter doesn't exist", async () => {
    setChapterStatus.mockResolvedValue(null);

    const result = await setChapterStatusAction("missing", { status: "PUBLISHED" });

    expect(result).toEqual({ error: "Chapter not found." });
  });
});

describe("deleteChapterAction", () => {
  it("soft-deletes via the DAL, passing the acting admin", async () => {
    deleteChapter.mockResolvedValue({ id: "ch1", deletedAt: new Date() });

    const result = await deleteChapterAction("ch1");

    expect(result).toEqual({ success: true });
    expect(deleteChapter).toHaveBeenCalledWith("ch1", "admin-1");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/chapters");
  });

  it("returns an error when the chapter doesn't exist", async () => {
    deleteChapter.mockResolvedValue(null);

    const result = await deleteChapterAction("missing");

    expect(result).toEqual({ error: "Chapter not found." });
  });
});

describe("restoreChapterAction", () => {
  it("restores via the DAL, passing the acting admin", async () => {
    restoreChapter.mockResolvedValue({ id: "ch1", deletedAt: null });

    const result = await restoreChapterAction("ch1");

    expect(result).toEqual({ success: true });
    expect(restoreChapter).toHaveBeenCalledWith("ch1", "admin-1");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/chapters");
  });

  it("returns an error when the chapter doesn't exist", async () => {
    restoreChapter.mockResolvedValue(null);

    const result = await restoreChapterAction("missing");

    expect(result).toEqual({ error: "Chapter not found." });
  });
});
