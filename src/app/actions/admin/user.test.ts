import { describe, it, expect, vi, beforeEach } from "vitest";

const requireSuperAdmin = vi.fn();
vi.mock("@/lib/rbac", () => ({ requireSuperAdmin }));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const updateUserRole = vi.fn();
vi.mock("@/lib/admin/userDal", () => ({ updateUserRole }));

const { updateUserRoleAction } = await import("./user");

const admin = { id: "admin-1", role: "SUPER_ADMIN" };

beforeEach(() => {
  vi.clearAllMocks();
  requireSuperAdmin.mockResolvedValue(admin);
});

describe("updateUserRoleAction", () => {
  it("requires super admin, not just any admin", async () => {
    requireSuperAdmin.mockRejectedValue(new Error("NOT_FOUND"));

    await expect(updateUserRoleAction({ userId: "u2", role: "CONTENT_ADMIN" })).rejects.toThrow("NOT_FOUND");
    expect(updateUserRole).not.toHaveBeenCalled();
  });

  it("rejects an invalid role value", async () => {
    const result = await updateUserRoleAction({ userId: "u2", role: "OWNER" });

    expect(result?.error).toBeTruthy();
    expect(updateUserRole).not.toHaveBeenCalled();
  });

  it("blocks a super admin from demoting their own account", async () => {
    const result = await updateUserRoleAction({ userId: "admin-1", role: "STUDENT" });

    expect(result).toEqual({ error: "You can't demote your own account." });
    expect(updateUserRole).not.toHaveBeenCalled();
  });

  it("allows a super admin to re-affirm their own SUPER_ADMIN role", async () => {
    updateUserRole.mockResolvedValue(undefined);

    const result = await updateUserRoleAction({ userId: "admin-1", role: "SUPER_ADMIN" });

    expect(result).toEqual({ success: true });
  });

  it("allows changing another user's role", async () => {
    const result = await updateUserRoleAction({ userId: "u2", role: "CONTENT_ADMIN" });

    expect(result).toEqual({ success: true });
    expect(updateUserRole).toHaveBeenCalledWith("u2", "CONTENT_ADMIN");
  });
});
