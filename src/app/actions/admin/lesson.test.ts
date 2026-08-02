import { describe, it, expect, vi, beforeEach } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const createLesson = vi.fn();
const updateLesson = vi.fn();
const deleteLesson = vi.fn();
const setLessonStatus = vi.fn();
vi.mock("@/lib/admin/lessonDal", () => ({ createLesson, updateLesson, deleteLesson, setLessonStatus }));

const { createLessonAction, updateLessonAction } = await import("./lesson");

const admin = { id: "admin-1", role: "CONTENT_ADMIN" };

const baseLesson = {
  id: "l1",
  chapterId: "ch1",
  title: "Newton's Laws",
  summary: "Intro",
  content: "Plain text",
  order: 0,
};

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue(admin);
});

describe("createLessonAction", () => {
  it("rejects malformed content blocks before touching the DAL", async () => {
    const result = await createLessonAction({
      ...baseLesson,
      contentBlocks: [{ type: "heading", level: 9, text: "x" }],
    });

    expect(result?.error).toBeTruthy();
    expect(createLesson).not.toHaveBeenCalled();
  });

  it("accepts valid content blocks and passes the acting admin through", async () => {
    createLesson.mockResolvedValue({ id: "l1" });
    const blocks = [{ type: "heading", level: 1, text: "Intro" }];

    const result = await createLessonAction({ ...baseLesson, contentBlocks: blocks });

    expect(result).toEqual({ success: true });
    expect(createLesson).toHaveBeenCalledWith(expect.objectContaining({ contentBlocks: blocks }), "admin-1");
  });

  it("allows a lesson with no content blocks (legacy plain-text lesson)", async () => {
    createLesson.mockResolvedValue({ id: "l1" });

    const result = await createLessonAction(baseLesson);

    expect(result).toEqual({ success: true });
    const [data, updatedById] = createLesson.mock.calls[0];
    expect(data.contentBlocks).toBeUndefined();
    expect(updatedById).toBe("admin-1");
  });
});

describe("updateLessonAction", () => {
  it("returns an error when the lesson doesn't exist", async () => {
    updateLesson.mockResolvedValue(null);

    const result = await updateLessonAction("missing", baseLesson);

    expect(result).toEqual({ error: "Lesson not found." });
  });

  it("succeeds and revalidates the student-facing lesson page template", async () => {
    updateLesson.mockResolvedValue({ id: "l1", version: 2 });

    const result = await updateLessonAction("l1", baseLesson);

    expect(result).toEqual({ success: true });
    expect(updateLesson).toHaveBeenCalledWith("l1", expect.any(Object), "admin-1");
    expect(revalidatePath).toHaveBeenCalledWith("/subject/[id]/chapter/[chapterId]/lesson/[lessonId]", "page");
  });
});
