import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { InlineRename } from "../components/InlineRename";
import type { DocumentListItem } from "../types";
import { useAuth } from "../AuthContext";

export function DocumentListPage() {
  const { loading: userLoading, user } = useAuth();
  const [docs, setDocs] = useState<DocumentListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (userLoading || !user) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await api.listDocuments();
        if (!cancelled) setDocs(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load documents");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, userLoading]);

  async function onCreate() {
    setBusy(true);
    setError(null);
    try {
      const doc = await api.createDocument();
      navigate(`/documents/${doc.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
      setBusy(false);
    }
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const doc = await api.importDocument(file);
      navigate(`/documents/${doc.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this document?")) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteDocument(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  function onRenamed(id: string, title: string) {
    setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, title } : d)));
  }

  const owned = docs.filter((d) => d.role === "owner");
  const shared = docs.filter((d) => d.role !== "owner");

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documents</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Owned by you and shared with your account.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="rounded-md border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium disabled:opacity-50"
          >
            Import TXT / MD
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.markdown,text/plain,text/markdown"
            className="hidden"
            onChange={(e) => void onImport(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void onCreate()}
            className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            New document
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      <Section
        title="Owned by you"
        items={owned}
        onDelete={onDelete}
        onRenamed={onRenamed}
        canDelete
      />
      <Section
        title="Shared with me"
        items={shared}
        onDelete={onDelete}
        onRenamed={onRenamed}
        canDelete={false}
      />
    </div>
  );
}

function Section({
  title,
  items,
  onDelete,
  onRenamed,
  canDelete,
}: {
  title: string;
  items: DocumentListItem[];
  onDelete: (id: string) => void;
  onRenamed: (id: string, title: string) => void;
  canDelete: boolean;
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Nothing here yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--line)] overflow-hidden rounded-lg border border-[var(--line)] bg-white/80">
          {items.map((doc) => {
            const canRename = doc.role === "owner" || doc.role === "edit";
            return (
              <li key={doc.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/documents/${doc.id}`}
                    className="block truncate font-medium text-[var(--ink)] no-underline hover:text-[var(--accent)]"
                  >
                    {doc.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {doc.role} · updated {new Date(doc.updated_at).toLocaleString()}
                  </p>
                  <InlineRename
                    documentId={doc.id}
                    title={doc.title}
                    canRename={canRename}
                    onRenamed={(t) => onRenamed(doc.id, t)}
                    variant="list"
                  />
                </div>
                <div className="flex shrink-0 items-center gap-3 pt-0.5">
                  {canDelete && (
                    <button
                      type="button"
                      className="text-sm text-[var(--danger)] hover:underline"
                      onClick={() => onDelete(doc.id)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
