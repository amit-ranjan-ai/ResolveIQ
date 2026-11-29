import { createContext } from "react";

import type { LiveNotification } from "@/services/notification-websocket";

export interface NotificationContextType {
  notifications: LiveNotification[];
  unreadCount: number;
  isConnected: boolean;
  isLoading: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const NotificationContext = createContext<
  NotificationContextType | undefined
>(undefined);
