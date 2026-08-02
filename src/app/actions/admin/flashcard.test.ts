import { describe, it, expect, vi, beforeEach } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const createFlashcard = vi.fn();
const updateFlashcard = vi.fn();
const deleteFlashcard = vi.fn();
const setFlashcardStatus = vi.fn();
vi.mock("@/lib/admin/flashcardDal", () => ({ createFlashcard, updateFlashcard, deleteFlashcard, setFlashcardStatus }));

const { createFlashcardAction, setFlashcardStatusAction, deleteFlashcardAction } = await import("./flashcard");

const admin = { id: "admin-1", role: "CONTENT_ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue(admin);
});

describe("createFlashcardAction", () => {
  it("rejects an empty front/back", async () => {
    const result = await createFlashcardAction({ lessonId: "l1", order: 0, front: "", back: "" });

    expect(result?.error).toBeTruthy();
    expect(createFlashcard).not.toHaveBeenCalled();
  });

  it("creates a flashcard, passing the acting admin as updatedBy", async () => {
    createFlashcard.mockResolvedValue({ id: "fc1" });

    const result = await createFlashcardAction({ lessonId: "l1", order: 0, front: "Q", back: "A" });

    expect(result).toEqual({ success: true });
    expect(createFlashcard).toHaveBeenCalledWith({ lessonId: "l1", order: 0, front: "Q", back: "A" }, "admin-1");
  });
});

describe("setFlashcardStatusAction", () => {
  it("publishes a flashcard", async () => {
    setFlashcardStatus.mockResolvedValue({ id: "fc1", status: "PUBLISHED" });

    const result = await setFlashcardStatusAction("fc1", "l1", { status: "PUBLISHED" });

    expect(result).toEqual({ success: true });
    expect(setFlashcardStatus).toHaveBeenCalledWith("fc1", "PUBLISHED", "admin-1");
  });

  it("returns an error when the flashcard doesn't exist", async () => {
    setFlashcardStatus.mockResolvedValue(null);

    const result = await setFlashcardStatusAction("missing", "l1", { status: "PUBLISHED" });

    expect(result).toEqual({ error: "Flashcard not found." });
  });
});

describe("deleteFlashcardAction", () => {
  it("deletes and revalidates the owning lesson's edit page", async () => {
    const result = await deleteFlashcardAction("fc1", "l1");

    expect(result).toEqual({ success: true });
    expect(deleteFlashcard).toHaveBeenCalledWith("fc1");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/lessons/l1/edit");
  });
});
