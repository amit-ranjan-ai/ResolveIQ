import { getAccessToken } from "@/services/auth";

export interface LiveNotification {
  id: string;
  organisation_id: string;
  recipient_membership_id: string;
  ticket_id: string | null;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

interface WebSocketMessage {
  type: "CONNECTED" | "NEW_NOTIFICATION";
  notification?: LiveNotification;
}

interface NotificationWebSocketOptions {
  organisationId: string;
  onNotification: (notification: LiveNotification) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

export function connectNotificationWebSocket({
  organisationId,
  onNotification,
  onConnected,
  onDisconnected,
}: NotificationWebSocketOptions): () => void {
  let socket: WebSocket | null = null;
  let reconnectTimer: number | undefined;
  let stopped = false;
  let reconnectDelay = 2000;

  function scheduleReconnect() {
    if (stopped || reconnectTimer !== undefined) return;

    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = undefined;
      connect();
    }, reconnectDelay);

    reconnectDelay = Math.min(reconnectDelay * 2, 30000);
  }

  function connect() {
    if (stopped) return;

    const token = getAccessToken();

    if (!token) {
      scheduleReconnect();
      return;
    }

    try {
      const apiUrl = new URL(import.meta.env.VITE_API_BASE_URL);

      apiUrl.protocol = apiUrl.protocol === "https:" ? "wss:" : "ws:";

      apiUrl.pathname =
        `${apiUrl.pathname.replace(/\/$/, "")}` +
        `/organisations/${encodeURIComponent(organisationId)}` +
        "/notifications/ws";

      apiUrl.search = "";

      const currentSocket = new WebSocket(apiUrl.toString());
      socket = currentSocket;

      currentSocket.onopen = () => {
        if (stopped || socket !== currentSocket) return;

        currentSocket.send(JSON.stringify({ token }));
      };

      currentSocket.onmessage = (event: MessageEvent<string>) => {
        if (stopped || socket !== currentSocket) return;

        try {
          const data = JSON.parse(event.data) as WebSocketMessage;

          if (data.type === "CONNECTED") {
            reconnectDelay = 2000;
            onConnected?.();
          }

          if (data.type === "NEW_NOTIFICATION" && data.notification) {
            onNotification(data.notification);
          }
        } catch {
          console.error("Invalid notification WebSocket message.");
        }
      };

      currentSocket.onclose = () => {
        if (socket !== currentSocket) return;

        socket = null;
        onDisconnected?.();
        scheduleReconnect();
      };

      currentSocket.onerror = () => {
        if (socket === currentSocket) {
          currentSocket.close();
        }
      };
    } catch (error) {
      console.error("Failed to connect notification WebSocket:", error);
      onDisconnected?.();
      scheduleReconnect();
    }
  }

  connect();

  return () => {
    stopped = true;

    if (reconnectTimer !== undefined) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = undefined;
    }

    const currentSocket = socket;
    socket = null;

    if (currentSocket) {
      currentSocket.close();
    }
  };
}
