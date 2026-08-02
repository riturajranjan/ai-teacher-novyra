import "server-only";
import type { Notification, NotificationType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/dal";
import type { Recommendation } from "@/lib/recommendations";

/** Real notifications for the current user, most recent first. Empty (never another user's) when unauthenticated. */
export async function getNotificationsForUser(limit = 30): Promise<Notification[]> {
  const user = await getCurrentUser();
  if (!user) return [];

  return prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadNotificationCount(): Promise<number> {
  const user = await getCurrentUser();
  if (!user) return 0;

  return prisma.notification.count({ where: { userId: user.id, isRead: false } });
}

/** A no-op for a notification that isn't owned by the current user — never marks or leaks another user's row. */
export async function markNotificationRead(notificationId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const owned = await prisma.notification.findFirst({ where: { id: notificationId, userId: user.id } });
  if (!owned) return;

  await prisma.notification.update({ where: { id: notificationId }, data: { isRead: true, readAt: new Date() } });
}

export async function markAllNotificationsRead(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
}

/** Maps a Recommendation's id (see src/lib/recommendations.ts) to the reminder type it represents. */
function typeForRecommendationId(id: string): NotificationType {
  if (id.startsWith("start-")) return "LESSON_REMINDER";
  if (id.startsWith("review-")) return "QUIZ_REMINDER";
  if (id === "todays-goal") return "DAILY_REMINDER";
  return "STREAK_REMINDER";
}

/**
 * Turns today's dashboard recommendations into persisted notifications for
 * the current user. Never re-derives the underlying weak-subject/streak/goal
 * logic — reuses whatever generateRecommendations already computed from real
 * data. `dedupeKey` (recommendation id + calendar day) plus the unique
 * constraint on (userId, dedupeKey) makes this safe to call on every
 * dashboard load without ever creating duplicate rows for the same day.
 */
export async function syncReminderNotifications(recommendations: Recommendation[]): Promise<void> {
  const user = await getCurrentUser();
  if (!user || recommendations.length === 0) return;

  const today = new Date().toISOString().slice(0, 10);

  await prisma.notification.createMany({
    data: recommendations.map((recommendation) => ({
      userId: user.id,
      type: typeForRecommendationId(recommendation.id),
      title: recommendation.title,
      body: recommendation.description,
      href: recommendation.href ?? null,
      dedupeKey: `${recommendation.id}:${today}`,
    })),
    skipDuplicates: true,
  });
}
