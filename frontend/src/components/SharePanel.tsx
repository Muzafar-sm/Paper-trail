import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import type { Permission, Share, User } from "../types";

interface Props {
  documentId: string;
  ownerId: string;
  onClose?: () => void;
}

export function SharePanel({ documentId, ownerId, onClose }: Props) {
  const { users } = useAuth();
  const [shares, setShares] = useState<Share[]>([]);
  const [targetId, setTargetId] = useState("");
  const [permission, setPermission] = useState<Permission>("view");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const candidates = users.filter((u: User) => u.id !== ownerId);

  async function refresh() {
    const data = await api.listShares(documentId);
    setShares(data);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await api.listShares(documentId);
        if (!cancelled) setShares(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load shares");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  useEffect(() => {
    if (!targetId && users.length > 0) {
      const first = users.find((u) => u.id !== ownerId);
      if (first) setTargetId(first.id);
    }
  }, [users, ownerId, targetId]);

  async function onShare(e: FormEvent) {
    e.preventDefault();
    if (!targetId) return;
    setBusy(true);
    setError(null);
    try {
      await api.createShare(documentId, targetId, permission);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Share failed");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(shareId: string) {
    setBusy(true);
    setError(null);
    try {
      await api.deleteShare(documentId, shareId);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Remove failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="rounded-lg border border-[var(--line)] bg-white/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="share-dialog-title"
          className="text-sm font-semibold tracking-wide uppercase text-[var(--muted)]"
        >
          Sharing
        </h2>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Close
          </button>
        )}
      </div>
      {error && <p className="mb-2 text-sm text-[var(--danger)]">{error}</p>}
      <ul className="mb-4 space-y-2">
        {shares.length === 0 && (
          <li className="text-sm text-[var(--muted)]">Not shared with anyone yet.</li>
        )}
        {shares.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
            <span>
              {s.user?.display_name ?? s.user_id.slice(0, 8)}
              <span className="ml-2 text-[var(--muted)]">({s.permission})</span>
              {s.user?.is_demo ? (
                <span className="ml-1 text-[10px] uppercase text-[var(--muted)]">demo</span>
              ) : null}
            </span>
            <button
              type="button"
              className="text-[var(--danger)] hover:underline disabled:opacity-50"
              disabled={busy}
              onClick={() => void onRemove(s.id)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => void onShare(e)}>
        <div className="flex-1">
          <label className="mb-1 block text-xs text-[var(--muted)]" htmlFor="share-user">
            User
          </label>
          <select
            id="share-user"
            className="w-full rounded-md border border-[var(--line)] bg-white px-2 py-1.5 text-sm"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
          >
            {candidates.map((u) => (
              <option key={u.id} value={u.id}>
                {u.display_name}
                {u.is_demo ? " (demo)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-[var(--muted)]" htmlFor="share-perm">
            Permission
          </label>
          <select
            id="share-perm"
            className="rounded-md border border-[var(--line)] bg-white px-2 py-1.5 text-sm"
            value={permission}
            onChange={(e) => setPermission(e.target.value as Permission)}
          >
            <option value="view">View</option>
            <option value="edit">Edit</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={busy || !targetId}
          className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Share
        </button>
      </form>
    </aside>
  );
}
