import { describe, it, expect, vi, beforeEach } from "vitest";

import type { Recommendation } from "@/lib/recommendations";

const userA = { id: "user-a" };

const getCurrentUser = vi.fn(async () => userA as typeof userA | null);
vi.mock("@/lib/dal", () => ({ getCurrentUser }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Args = any;

const prismaMock = {
  notification: {
    findMany: vi.fn(async (args: Args) => (void args, [] as unknown[])),
    count: vi.fn(async (args: Args) => (void args, 0)),
    findFirst: vi.fn(async (args: Args) => (void args, null as unknown)),
    update: vi.fn(async (args: Args) => (void args, { id: "n1" })),
    updateMany: vi.fn(async (args: Args) => (void args, { count: 0 })),
    createMany: vi.fn(async (args: Args) => (void args, { count: 0 })),
  },
};
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const {
  getNotificationsForUser,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  syncReminderNotifications,
} = await import("./notificationDal");

function reset() {
  getCurrentUser.mockResolvedValue(userA);
  prismaMock.notification.findMany.mockResolvedValue([]);
  prismaMock.notification.count.mockResolvedValue(0);
  prismaMock.notification.findFirst.mockResolvedValue(null);
  prismaMock.notification.update.mockResolvedValue({ id: "n1" });
  prismaMock.notification.updateMany.mockResolvedValue({ count: 0 });
  prismaMock.notification.createMany.mockResolvedValue({ count: 0 });
}

beforeEach(() => {
  vi.clearAllMocks();
  reset();
});

describe("getNotificationsForUser", () => {
  it("returns an empty list when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await getNotificationsForUser()).toEqual([]);
  });

  it("scopes the query to the current user, most recent first", async () => {
    await getNotificationsForUser();
    expect(prismaMock.notification.findMany.mock.calls[0][0]).toMatchObject({
      where: { userId: "user-a" },
      orderBy: { createdAt: "desc" },
    });
  });
});

describe("getUnreadNotificationCount", () => {
  it("returns 0 when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect(await getUnreadNotificationCount()).toBe(0);
  });

  it("counts only the current user's unread notifications", async () => {
    prismaMock.notification.count.mockResolvedValue(3);
    expect(await getUnreadNotificationCount()).toBe(3);
    expect(prismaMock.notification.count.mock.calls[0][0]).toEqual({
      where: { userId: "user-a", isRead: false },
    });
  });
});

describe("markNotificationRead", () => {
  it("does nothing for a notification that isn't owned by the current user", async () => {
    prismaMock.notification.findFirst.mockResolvedValue(null);
    await markNotificationRead("n-x");
    expect(prismaMock.notification.update).not.toHaveBeenCalled();
  });

  it("marks an owned notification read", async () => {
    prismaMock.notification.findFirst.mockResolvedValue({ id: "n1", userId: "user-a" });
    await markNotificationRead("n1");
    expect(prismaMock.notification.update).toHaveBeenCalledWith({
      where: { id: "n1" },
      data: expect.objectContaining({ isRead: true }),
    });
  });
});

describe("markAllNotificationsRead", () => {
  it("does nothing when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    await markAllNotificationsRead();
    expect(prismaMock.notification.updateMany).not.toHaveBeenCalled();
  });

  it("updates every unread notification for the current user", async () => {
    await markAllNotificationsRead();
    expect(prismaMock.notification.updateMany.mock.calls[0][0]).toMatchObject({
      where: { userId: "user-a", isRead: false },
      data: { isRead: true },
    });
  });
});

describe("syncReminderNotifications", () => {
  const recommendations: Recommendation[] = [
    { id: "start-1", title: "Start Physics", description: "d", href: "/subject/1", priority: "high" },
    { id: "review-2", title: "Review Chemistry", description: "d", href: "/subject/2", priority: "high" },
    { id: "todays-goal", title: "Finish today's goal", description: "d", priority: "medium" },
    { id: "streak", title: "5-day streak", description: "d", priority: "low" },
  ];

  it("does nothing when there is no authenticated user", async () => {
    getCurrentUser.mockResolvedValue(null);
    await syncReminderNotifications(recommendations);
    expect(prismaMock.notification.createMany).not.toHaveBeenCalled();
  });

  it("does nothing for an empty recommendation list", async () => {
    await syncReminderNotifications([]);
    expect(prismaMock.notification.createMany).not.toHaveBeenCalled();
  });

  it("maps each recommendation id to the correct reminder type and skips duplicates", async () => {
    await syncReminderNotifications(recommendations);

    const call = prismaMock.notification.createMany.mock.calls[0][0];
    expect(call.skipDuplicates).toBe(true);
    expect(call.data.map((row: Args) => row.type)).toEqual([
      "LESSON_REMINDER",
      "QUIZ_REMINDER",
      "DAILY_REMINDER",
      "STREAK_REMINDER",
    ]);
    expect(call.data.every((row: Args) => row.userId === "user-a")).toBe(true);
    expect(call.data[0].dedupeKey).toMatch(/^start-1:\d{4}-\d{2}-\d{2}$/);
  });
});
