import type { AwarenessUser, ConnectionStatus } from "../collab/types";

interface Props {
  status: ConnectionStatus;
  collaborators: AwarenessUser[];
  syncLabel?: string;
}

export function PresenceHeader({ status, collaborators, syncLabel }: Props) {
  const statusColor =
    status === "Connected"
      ? "text-[var(--accent)]"
      : status === "Connecting" || status === "Reconnecting"
        ? "text-[var(--warn)]"
        : "text-[var(--danger)]";

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <span className={`font-semibold ${statusColor}`}>{status}</span>
      {syncLabel && <span className="text-[var(--muted)]">{syncLabel}</span>}
      <div className="flex items-center gap-1">
        <span className="text-[var(--muted)]">{collaborators.length} online</span>
        <div className="ml-1 flex -space-x-1.5">
          {collaborators.slice(0, 6).map((c) => (
            <span
              key={c.userId}
              title={c.name}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white"
              style={{ backgroundColor: c.color }}
            >
              {c.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
