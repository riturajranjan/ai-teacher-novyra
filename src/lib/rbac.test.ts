import { describe, it, expect, vi, beforeEach } from "vitest";

const getCurrentUser = vi.fn();
vi.mock("@/lib/dal", () => ({ getCurrentUser }));

const redirect = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const notFound = vi.fn(() => {
  throw new Error("NOT_FOUND");
});
vi.mock("next/navigation", () => ({ redirect, notFound }));

const { requireRole, requireAdmin, requireSuperAdmin, hasRole } = await import("./rbac");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("requireRole", () => {
  it("redirects to /login when no one is signed in", async () => {
    getCurrentUser.mockResolvedValue(null);

    await expect(requireRole(["SUPER_ADMIN"])).rejects.toThrow("REDIRECT:/login");
  });

  it("calls notFound (not a 403) when the signed-in user's role isn't allowed", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "STUDENT" });

    await expect(requireRole(["SUPER_ADMIN", "CONTENT_ADMIN"])).rejects.toThrow("NOT_FOUND");
  });

  it("returns the user when their role is in the allowed list", async () => {
    const user = { id: "u1", role: "CONTENT_ADMIN" };
    getCurrentUser.mockResolvedValue(user);

    await expect(requireRole(["SUPER_ADMIN", "CONTENT_ADMIN"])).resolves.toBe(user);
  });
});

describe("requireAdmin", () => {
  it("allows CONTENT_ADMIN", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "CONTENT_ADMIN" });

    await expect(requireAdmin()).resolves.toMatchObject({ role: "CONTENT_ADMIN" });
  });

  it("allows SUPER_ADMIN", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "SUPER_ADMIN" });

    await expect(requireAdmin()).resolves.toMatchObject({ role: "SUPER_ADMIN" });
  });

  it("rejects STUDENT", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "STUDENT" });

    await expect(requireAdmin()).rejects.toThrow("NOT_FOUND");
  });
});

describe("requireSuperAdmin", () => {
  it("rejects CONTENT_ADMIN", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "CONTENT_ADMIN" });

    await expect(requireSuperAdmin()).rejects.toThrow("NOT_FOUND");
  });

  it("allows SUPER_ADMIN", async () => {
    getCurrentUser.mockResolvedValue({ id: "u1", role: "SUPER_ADMIN" });

    await expect(requireSuperAdmin()).resolves.toMatchObject({ role: "SUPER_ADMIN" });
  });
});

describe("hasRole", () => {
  it("returns false for a null/undefined user", () => {
    expect(hasRole(null, ["SUPER_ADMIN"])).toBe(false);
    expect(hasRole(undefined, ["SUPER_ADMIN"])).toBe(false);
  });

  it("returns true only when the user's role is in the list", () => {
    expect(hasRole({ role: "SUPER_ADMIN" }, ["SUPER_ADMIN"])).toBe(true);
    expect(hasRole({ role: "STUDENT" }, ["SUPER_ADMIN", "CONTENT_ADMIN"])).toBe(false);
  });
});
