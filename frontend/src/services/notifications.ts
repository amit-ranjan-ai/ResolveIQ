import { api } from "@/services/api";
import type { LiveNotification } from "@/services/notification-websocket";

export interface UnreadNotificationCountResponse {
  unread_count: number;
}

export interface MarkAllNotificationsReadResponse {
  updated_count: number;
}

export interface NotificationPreferences {
  id: string;
  organisation_id: string;
  membership_id: string;
  ticket_assignments: boolean;
  ticket_status_changes: boolean;
  ticket_comments: boolean;
  sla_alerts: boolean;
  created_at: string;
  updated_at: string;
}

export type NotificationPreferencesUpdate = Partial<
  Pick<
    NotificationPreferences,
    | "ticket_assignments"
    | "ticket_status_changes"
    | "ticket_comments"
    | "sla_alerts"
  >
>;

export async function getNotifications(
  organisationId: string,
  unreadOnly = false,
  limit = 50,
): Promise<LiveNotification[]> {
  const response = await api.get<LiveNotification[]>(
    `/organisations/${organisationId}/notifications`,
    { params: { unread_only: unreadOnly, limit } },
  );

  return response.data;
}

export async function getUnreadNotificationCount(
  organisationId: string,
): Promise<number> {
  const response = await api.get<UnreadNotificationCountResponse>(
    `/organisations/${organisationId}/notifications/unread-count`,
  );

  return response.data.unread_count;
}

export async function markNotificationAsRead(
  organisationId: string,
  notificationId: string,
): Promise<LiveNotification> {
  const response = await api.patch<LiveNotification>(
    `/organisations/${organisationId}/notifications/${notificationId}/read`,
  );

  return response.data;
}

export async function markAllNotificationsAsRead(
  organisationId: string,
): Promise<number> {
  const response = await api.patch<MarkAllNotificationsReadResponse>(
    `/organisations/${organisationId}/notifications/read-all`,
  );

  return response.data.updated_count;
}

export async function getNotificationPreferences(
  organisationId: string,
): Promise<NotificationPreferences> {
  const response = await api.get<NotificationPreferences>(
    `/organisations/${organisationId}/notification-preferences`,
  );

  return response.data;
}

export async function updateNotificationPreferences(
  organisationId: string,
  updates: NotificationPreferencesUpdate,
): Promise<NotificationPreferences> {
  const response = await api.patch<NotificationPreferences>(
    `/organisations/${organisationId}/notification-preferences`,
    updates,
  );

  return response.data;
}
