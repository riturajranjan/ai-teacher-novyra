import { describe, it, expect, vi, beforeEach } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const createBoard = vi.fn();
const updateBoard = vi.fn();
const deleteBoard = vi.fn();
vi.mock("@/lib/admin/boardDal", () => ({ createBoard, updateBoard, deleteBoard }));

const { createBoardAction, updateBoardAction, deleteBoardAction } = await import("./board");

const admin = { id: "admin-1", role: "CONTENT_ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue(admin);
});

describe("createBoardAction", () => {
  it("requires an admin role before touching the DAL", async () => {
    requireAdmin.mockRejectedValue(new Error("NOT_FOUND"));

    await expect(createBoardAction({ id: "cbse", title: "CBSE", subtitle: "x", icon: "Icon" })).rejects.toThrow(
      "NOT_FOUND",
    );
    expect(createBoard).not.toHaveBeenCalled();
  });

  it("rejects invalid input before touching the DAL", async () => {
    const result = await createBoardAction({ id: "", title: "", subtitle: "", icon: "" });

    expect(result?.error).toBeTruthy();
    expect(createBoard).not.toHaveBeenCalled();
  });

  it("rejects an uppercase id", async () => {
    const result = await createBoardAction({ id: "CBSE", title: "CBSE", subtitle: "National", icon: "GraduationCap" });

    expect(result?.error).toBeTruthy();
    expect(createBoard).not.toHaveBeenCalled();
  });

  it("creates a board, passing the acting admin as updatedBy", async () => {
    const result = await createBoardAction({
      id: "cbse",
      title: "CBSE",
      subtitle: "National",
      icon: "GraduationCap",
      features: ["a"],
    });

    expect(result).toEqual({ success: true });
    expect(createBoard).toHaveBeenCalledWith(
      { id: "cbse", title: "CBSE", subtitle: "National", icon: "GraduationCap", features: ["a"] },
      "admin-1",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/admin/boards");
  });
});

describe("updateBoardAction", () => {
  it("returns an error when the board doesn't exist", async () => {
    updateBoard.mockResolvedValue(null);

    const result = await updateBoardAction("missing", { title: "X", subtitle: "Y", icon: "Z", features: [] });

    expect(result).toEqual({ error: "Board not found." });
  });

  it("succeeds and revalidates both the list and edit page", async () => {
    updateBoard.mockResolvedValue({ id: "cbse", version: 2 });

    const result = await updateBoardAction("cbse", {
      title: "CBSE",
      subtitle: "National",
      icon: "GraduationCap",
      features: [],
    });

    expect(result).toEqual({ success: true });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/boards");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/boards/cbse/edit");
  });
});

describe("deleteBoardAction", () => {
  it("surfaces the DAL's blocked-deletion reason instead of failing silently", async () => {
    deleteBoard.mockResolvedValue({
      ok: false,
      reason: "Remove this board's class/subject links and board-scoped chapters first.",
    });

    const result = await deleteBoardAction("cbse");

    expect(result).toEqual({ error: "Remove this board's class/subject links and board-scoped chapters first." });
  });

  it("deletes and revalidates on success", async () => {
    deleteBoard.mockResolvedValue({ ok: true });

    const result = await deleteBoardAction("cbse");

    expect(result).toEqual({ success: true });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/boards");
  });
});
