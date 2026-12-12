import { useEffect, useState } from "react";
import { api } from "../api";
import type { DocumentVersion } from "../types";

interface Props {
  documentId: string;
  isOwner: boolean;
  onRestored: () => void;
}

export function VersionHistory({ documentId, isOwner, onRestored }: Props) {
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DocumentVersion | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const data = await api.listVersions(documentId);
    setVersions(data);
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await api.listVersions(documentId);
        if (!cancelled) setVersions(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load versions");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [documentId]);

  async function saveSnapshot() {
    setBusy(true);
    setError(null);
    try {
      await api.createVersion(documentId, "Manual snapshot");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Snapshot failed");
    } finally {
      setBusy(false);
    }
  }

  async function restore(versionId: string) {
    if (!confirm("Restore this version? Current Yjs state will be re-seeded from the snapshot.")) return;
    setBusy(true);
    setError(null);
    try {
      await api.restoreVersion(documentId, versionId);
      onRestored();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="rounded-lg border border-[var(--line)] bg-white/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">
          Versions
        </h2>
        <button
          type="button"
          disabled={busy}
          onClick={() => void saveSnapshot()}
          className="text-xs font-medium text-[var(--accent)] hover:underline disabled:opacity-50"
        >
          Save snapshot
        </button>
      </div>
      {error && <p className="mb-2 text-sm text-[var(--danger)]">{error}</p>}
      <ul className="max-h-64 space-y-2 overflow-auto">
        {versions.length === 0 && (
          <li className="text-sm text-[var(--muted)]">No snapshots yet.</li>
        )}
        {versions.map((v) => (
          <li key={v.id} className="rounded border border-[var(--line)] bg-white px-2 py-2 text-xs">
            <p className="font-medium text-[var(--ink)]">{v.label}</p>
            <p className="text-[var(--muted)]">{new Date(v.created_at).toLocaleString()}</p>
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                className="text-[var(--accent)] hover:underline"
                onClick={() => setPreview(v)}
              >
                Preview
              </button>
              {isOwner && (
                <button
                  type="button"
                  disabled={busy}
                  className="text-[var(--danger)] hover:underline disabled:opacity-50"
                  onClick={() => void restore(v.id)}
                >
                  Restore
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {preview && (
        <div className="mt-3 rounded border border-[var(--line)] bg-[var(--paper)] p-2 text-xs">
          <div className="mb-1 flex justify-between">
            <span className="font-semibold">Preview: {preview.label}</span>
            <button type="button" onClick={() => setPreview(null)} className="text-[var(--muted)]">
              Close
            </button>
          </div>
          <pre className="max-h-40 overflow-auto whitespace-pre-wrap">
            {JSON.stringify(preview.content, null, 2)}
          </pre>
        </div>
      )}
    </aside>
  );
}
