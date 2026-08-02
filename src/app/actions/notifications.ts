"use server";

import { requireUser } from "@/lib/dal";
import {
  getNotificationsForUser,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} from "@/lib/notificationDal";
import { notificationIdSchema } from "@/lib/validation/notification";

export async function getNotifications() {
  await requireUser();
  return getNotificationsForUser();
}

export async function getUnreadCount() {
  await requireUser();
  return getUnreadNotificationCount();
}

export type MarkAsReadState = { error: string } | undefined;

export async function markAsRead(input: { notificationId: string }): Promise<MarkAsReadState> {
  await requireUser();

  const parsed = notificationIdSchema.safeParse(input.notificationId);
  if (!parsed.success) {
    return { error: "Invalid request." };
  }

  await markNotificationRead(parsed.data);
  return undefined;
}

export async function markAllAsRead(): Promise<void> {
  await requireUser();
  await markAllNotificationsRead();
}
