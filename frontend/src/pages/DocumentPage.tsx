import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, getStoredToken } from "../api";
import { useAuth } from "../AuthContext";
import { CollaborationEditor } from "../components/CollaborationEditor";
import { InlineRename } from "../components/InlineRename";
import { SharePanel } from "../components/SharePanel";
import { VersionHistory } from "../components/VersionHistory";
import type { ConnectionStatus } from "../collab/types";
import type { DocumentDetail } from "../types";

export function DocumentPage() {
  const { id } = useParams<{ id: string }>();
  const { loading: userLoading, user, token } = useAuth();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accessRevoked, setAccessRevoked] = useState(false);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>("Connecting");
  const [editorKey, setEditorKey] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!id || userLoading || !user) return;
    let cancelled = false;
    setDoc(null);
    setError(null);
    setAccessRevoked(false);
    setShareOpen(false);
    void (async () => {
      try {
        const data = await api.getDocument(id);
        if (cancelled) return;
        setDoc(data);
      } catch (err) {
        if (!cancelled) {
          setDoc(null);
          setError(err instanceof Error ? err.message : "Failed to load document");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, user, userLoading]);

  useEffect(() => {
    if (!shareOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setShareOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shareOpen]);

  if (error && !doc) {
    return (
      <div>
        <Link to="/" className="text-sm text-[var(--accent)] no-underline hover:underline">
          ← Documents
        </Link>
        <p className="mt-4 text-[var(--danger)]">{error}</p>
      </div>
    );
  }

  if (!doc || !user) {
    return <p className="text-sm text-[var(--muted)]">Loading document…</p>;
  }

  const editable = doc.role === "owner" || doc.role === "edit";
  const authToken = token || getStoredToken() || "";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="text-sm text-[var(--accent)] no-underline hover:underline">
            ← Documents
          </Link>
          <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
            <span className="rounded bg-[var(--paper-2)] px-2 py-0.5 uppercase tracking-wide">
              {doc.role}
            </span>
            <span>{connStatus}</span>
            {doc.role === "owner" && (
              <button
                type="button"
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white"
                onClick={() => setShareOpen(true)}
              >
                Share
              </button>
            )}
            {doc.role === "owner" && (
              <button
                type="button"
                className="text-[var(--danger)] hover:underline"
                onClick={() => {
                  void (async () => {
                    if (!confirm("Delete this document?")) return;
                    await api.deleteDocument(doc.id);
                    navigate("/");
                  })();
                }}
              >
                Delete
              </button>
            )}
          </div>
        </div>

        {!editable && (
          <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-[var(--warn)]">
            View only — you can read this document but cannot edit it.
          </div>
        )}

        {accessRevoked && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">
            Your access to this document was revoked.{" "}
            <Link to="/" className="underline">
              Back to documents
            </Link>
          </div>
        )}

        {error && <p className="mb-3 text-sm text-[var(--danger)]">{error}</p>}

        <InlineRename
          documentId={doc.id}
          title={doc.title}
          canRename={editable}
          variant="editor"
          onRenamed={(title) => setDoc((prev) => (prev ? { ...prev, title } : prev))}
        />

        <div className="rounded-lg border border-[var(--line)] bg-white/80 p-4 sm:p-6">
          {!accessRevoked && authToken ? (
            <CollaborationEditor
              key={`${doc.id}-${editorKey}`}
              documentId={doc.id}
              token={authToken}
              userId={user.id}
              displayName={user.display_name}
              canEdit={editable}
              onAccessRevoked={() => setAccessRevoked(true)}
              onStatusChange={setConnStatus}
            />
          ) : (
            <p className="text-sm text-[var(--muted)]">Collaboration unavailable.</p>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <VersionHistory
          documentId={doc.id}
          isOwner={doc.role === "owner"}
          onRestored={() => {
            setEditorKey((k) => k + 1);
            void api.getDocument(doc.id).then(setDoc);
          }}
        />
      </div>
      {shareOpen && doc.role === "owner" && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-dialog-title"
            className="w-full max-w-md"
            onClick={(event) => event.stopPropagation()}
          >
            <SharePanel
              documentId={doc.id}
              ownerId={doc.owner_id}
              onClose={() => setShareOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
