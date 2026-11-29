import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/contexts/use-auth";
import { useOrganisation } from "@/contexts/use-organisation";
import { NotificationContext } from "@/contexts/notification-context-value";

import {
  connectNotificationWebSocket,
  type LiveNotification,
} from "@/services/notification-websocket";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "@/services/notifications";

interface NotificationState {
  organisationId: string | null;
  notifications: LiveNotification[];
  unreadCount: number;
  isConnected: boolean;
}

const initialNotificationState: NotificationState = {
  organisationId: null,
  notifications: [],
  unreadCount: 0,
  isConnected: false,
};

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { selectedOrganisationId } = useOrganisation();

  const hasUser = Boolean(user);

  const [state, setState] = useState<NotificationState>(
    initialNotificationState,
  );
  const [loadingOrganisationId, setLoadingOrganisationId] = useState<
    string | null
  >(null);

  const activeOrganisationRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  const currentOrganisationId =
    !isAuthLoading && hasUser ? selectedOrganisationId || null : null;

  // Never expose notification data belonging to another organisation.
  const currentState =
    state.organisationId === currentOrganisationId
      ? state
      : initialNotificationState;

  const isLoading =
    currentOrganisationId !== null &&
    loadingOrganisationId === currentOrganisationId;

  const refreshNotifications = useCallback(async () => {
    if (!selectedOrganisationId) return;

    const organisationId = selectedOrganisationId;
    const requestId = ++requestIdRef.current;

    if (activeOrganisationRef.current !== organisationId) return;

    setLoadingOrganisationId(organisationId);

    try {
      const [notificationData, unreadCountData] = await Promise.all([
        getNotifications(organisationId),
        getUnreadNotificationCount(organisationId),
      ]);

      if (
        requestId !== requestIdRef.current ||
        activeOrganisationRef.current !== organisationId
      ) {
        return;
      }

      setState({
        organisationId,
        notifications: notificationData,
        unreadCount: unreadCountData,
        isConnected:
          state.organisationId === organisationId && state.isConnected,
      });
    } catch (error) {
      if (
        requestId === requestIdRef.current &&
        activeOrganisationRef.current === organisationId
      ) {
        console.error("Failed to load notifications:", error);
      }
    } finally {
      if (
        requestId === requestIdRef.current &&
        activeOrganisationRef.current === organisationId
      ) {
        setLoadingOrganisationId(null);
      }
    }
  }, [selectedOrganisationId, state.organisationId, state.isConnected]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!selectedOrganisationId) return;

      const organisationId = selectedOrganisationId;

      const updatedNotification = await markNotificationAsRead(
        organisationId,
        notificationId,
      );

      if (activeOrganisationRef.current !== organisationId) return;

      setState((current) => {
        if (current.organisationId !== organisationId) return current;

        const existingNotification = current.notifications.find(
          (notification) => notification.id === notificationId,
        );

        if (!existingNotification) return current;

        return {
          ...current,
          notifications: current.notifications.map((notification) =>
            notification.id === notificationId
              ? updatedNotification
              : notification,
          ),
          unreadCount: existingNotification.is_read
            ? current.unreadCount
            : Math.max(0, current.unreadCount - 1),
        };
      });
    },
    [selectedOrganisationId],
  );

  const markAllAsRead = useCallback(async () => {
    if (!selectedOrganisationId) return;

    const organisationId = selectedOrganisationId;

    await markAllNotificationsAsRead(organisationId);

    if (activeOrganisationRef.current !== organisationId) return;

    const readAt = new Date().toISOString();

    setState((current) =>
      current.organisationId === organisationId
        ? {
            ...current,
            notifications: current.notifications.map((notification) => ({
              ...notification,
              is_read: true,
              read_at: notification.read_at ?? readAt,
            })),
            unreadCount: 0,
          }
        : current,
    );
  }, [selectedOrganisationId]);

  const addNotification = useCallback((notification: LiveNotification) => {
    const organisationId = activeOrganisationRef.current;

    if (!organisationId || notification.organisation_id !== organisationId) {
      return;
    }

    setState((current) => {
      if (current.organisationId !== organisationId) return current;

      if (current.notifications.some((item) => item.id === notification.id)) {
        return current;
      }

      return {
        ...current,
        notifications: [notification, ...current.notifications].slice(0, 100),
        unreadCount: notification.is_read
          ? current.unreadCount
          : current.unreadCount + 1,
      };
    });
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;

    const organisationId = hasUser ? selectedOrganisationId || null : null;

    activeOrganisationRef.current = organisationId;
    requestIdRef.current += 1;

    if (!organisationId) return;

    const disconnect = connectNotificationWebSocket({
      organisationId,
      onNotification: addNotification,
      onConnected: () => {
        if (activeOrganisationRef.current === organisationId) {
          setState((current) => ({
            ...current,
            organisationId,
            isConnected: true,
          }));
        }
      },
      onDisconnected: () => {
        if (activeOrganisationRef.current === organisationId) {
          setState((current) =>
            current.organisationId === organisationId
              ? { ...current, isConnected: false }
              : current,
          );
        }
      },
    });

    // Start the initial data request after the effect has completed.
    void Promise.resolve().then(() => {
      if (activeOrganisationRef.current === organisationId) {
        void refreshNotifications();
      }
    });

    return () => {
      disconnect();

      if (activeOrganisationRef.current === organisationId) {
        activeOrganisationRef.current = null;
      }
    };
  }, [
    hasUser,
    isAuthLoading,
    selectedOrganisationId,
    refreshNotifications,
    addNotification,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: currentState.notifications,
        unreadCount: currentState.unreadCount,
        isConnected: currentState.isConnected,
        isLoading,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
