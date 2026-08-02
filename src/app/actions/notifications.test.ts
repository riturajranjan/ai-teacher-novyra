import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUser = { id: "user-1", name: "Test User", email: "test@example.com" };

const requireUser = vi.fn(async () => mockUser);
vi.mock("@/lib/dal", () => ({ requireUser }));

const getNotificationsForUser = vi.fn();
const getUnreadNotificationCount = vi.fn();
const markNotificationRead = vi.fn();
const markAllNotificationsRead = vi.fn();

vi.mock("@/lib/notificationDal", () => ({
  getNotificationsForUser,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
}));

const { getNotifications, getUnreadCount, markAsRead, markAllAsRead } = await import("./notifications");

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(mockUser);
  getNotificationsForUser.mockResolvedValue([{ id: "n1" }]);
  getUnreadNotificationCount.mockResolvedValue(2);
  markNotificationRead.mockResolvedValue(undefined);
  markAllNotificationsRead.mockResolvedValue(undefined);
});

describe("getNotifications", () => {
  it("requires an authenticated user", async () => {
    await getNotifications();
    expect(requireUser).toHaveBeenCalled();
  });

  it("returns whatever the DAL resolves", async () => {
    expect(await getNotifications()).toEqual([{ id: "n1" }]);
  });
});

describe("getUnreadCount", () => {
  it("requires an authenticated user", async () => {
    await getUnreadCount();
    expect(requireUser).toHaveBeenCalled();
  });

  it("returns whatever the DAL resolves", async () => {
    expect(await getUnreadCount()).toBe(2);
  });
});

describe("markAsRead", () => {
  it("rejects a malformed notification id without calling the DAL", async () => {
    const result = await markAsRead({ notificationId: "" });
    expect(result).toEqual({ error: "Invalid request." });
    expect(markNotificationRead).not.toHaveBeenCalled();
  });

  it("marks a valid notification id read", async () => {
    const result = await markAsRead({ notificationId: "n1" });
    expect(result).toBeUndefined();
    expect(markNotificationRead).toHaveBeenCalledWith("n1");
  });
});

describe("markAllAsRead", () => {
  it("requires an authenticated user and marks everything read", async () => {
    await markAllAsRead();
    expect(requireUser).toHaveBeenCalled();
    expect(markAllNotificationsRead).toHaveBeenCalled();
  });
});
