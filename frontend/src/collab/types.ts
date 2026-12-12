export type ConnectionStatus = "Connecting" | "Connected" | "Reconnecting" | "Offline";

export interface AwarenessUser {
  userId: string;
  name: string;
  color: string;
}
