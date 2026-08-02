"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Notification, NotificationType } from "@prisma/client";

import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from "@/app/actions/notifications";
import { formatRelativeTime } from "@/lib/activityDisplay";

const NOTIFICATION_TYPE_ICONS: Record<NotificationType, string> = {
  LESSON_REMINDER: "auto_stories",
  QUIZ_REMINDER: "quiz",
  DAILY_REMINDER: "schedule",
  STREAK_REMINDER: "local_fire_department",
};

interface NotificationRowProps {
  notification: Notification;
  onSelect: (notification: Notification) => void;
}

function NotificationRow({ notification, onSelect }: NotificationRowProps) {
  const inner = (
    <div
      className={`flex items-start gap-3 rounded-xl p-2 -mx-2 transition-colors hover:bg-white/5 cursor-pointer ${
        notification.isRead ? "" : "bg-primary/5"
      }`}
      onClick={() => onSelect(notification)}
    >
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-primary text-[18px]">
          {NOTIFICATION_TYPE_ICONS[notification.type]}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-label-md font-medium truncate">{notification.title}</p>
        <p className="text-[11px] text-on-surface-variant line-clamp-2">{notification.body}</p>
        <p className="text-[10px] text-on-surface-variant mt-0.5">{formatRelativeTime(notification.createdAt)}</p>
      </div>
      {!notification.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />}
    </div>
  );

  return (
    <li>
      {notification.href ? (
        <Link href={notification.href} onClick={() => onSelect(notification)}>
          {inner}
        </Link>
      ) : (
        inner
      )}
    </li>
  );
}

/**
 * Self-contained like useAITeacherChat — fetches its own data via server
 * actions rather than being prop-drilled through the many pages that render
 * DashboardLayout with their own headerStats.
 */
export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    const [list, count] = await Promise.all([getNotifications(), getUnreadCount()]);
    setNotifications(list);
    setUnreadCount(count);
    setLoaded(true);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client fetch on mount; no server-rendered data available here since Header/DashboardLayout are client components not threaded per-page
    void refresh();
  }, [refresh]);

  const handleToggle = () => {
    setOpen((prev) => !prev);
    if (!loaded) void refresh();
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, isRead: true })));
    setUnreadCount(0);
    await markAllAsRead();
  };

  const handleSelect = useCallback((notification: Notification) => {
    setOpen(false);
    if (notification.isRead) return;

    setNotifications((prev) =>
      prev.map((existing) => (existing.id === notification.id ? { ...existing, isRead: true } : existing)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    void markAsRead({ notificationId: notification.id });
  }, []);

  return (
    <div className="relative">
      <button
        onClick={handleToggle}
        className="relative p-2 text-on-surface-variant hover:bg-white/5 rounded-full transition-all"
      >
        <span className="material-symbols-outlined text-[24px]">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-80 glass-panel premium-border rounded-2xl p-4 z-50">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-label-md font-bold">Notifications</h3>
              {unreadCount > 0 && (
                <button onClick={() => void handleMarkAllRead()} className="text-[11px] text-primary hover:underline">
                  Mark all as read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-on-surface-variant text-label-md">No notifications yet.</p>
            ) : (
              <ul className="space-y-3 max-h-80 overflow-y-auto">
                {notifications.map((notification) => (
                  <NotificationRow key={notification.id} notification={notification} onSelect={handleSelect} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
