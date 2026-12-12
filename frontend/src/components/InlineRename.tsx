import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { api, ApiError } from "../api";

interface Props {
  documentId: string;
  title: string;
  canRename: boolean;
  onRenamed: (title: string) => void;
  variant?: "list" | "editor";
}

export function InlineRename({
  documentId,
  title,
  canRename,
  onRenamed,
  variant = "list",
}: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(title);
  }, [title]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    if (!success) return;
    const t = window.setTimeout(() => setSuccess(null), 2000);
    return () => window.clearTimeout(t);
  }, [success]);

  function startEdit() {
    if (!canRename) return;
    setError(null);
    setSuccess(null);
    setValue(title);
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setValue(title);
    setError(null);
  }

  async function save() {
    const next = value.trim();
    if (!next) {
      setError("Title cannot be empty");
      return;
    }
    if (next === title) {
      setEditing(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await api.updateDocument(documentId, { title: next });
      onRenamed(updated.title);
      setEditing(false);
      setSuccess("Title updated");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Rename failed");
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void save();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  }

  if (editing) {
    return (
      <div className={variant === "editor" ? "mb-4 w-full" : "min-w-0 flex-1"}>
        <input
          ref={inputRef}
          value={value}
          disabled={busy}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            /* keep editing until Enter/Escape/Save — blur alone does not cancel */
          }}
          className={
            variant === "editor"
              ? "w-full border-0 border-b border-[var(--accent)] bg-transparent text-3xl font-semibold tracking-tight outline-none"
              : "w-full rounded-md border border-[var(--accent)] bg-white px-2 py-1 text-sm font-medium outline-none"
          }
          aria-label="Document title"
        />
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={busy}
            onClick={() => void save()}
            className="font-medium text-[var(--accent)] hover:underline disabled:opacity-50"
          >
            Save
          </button>
          <button type="button" disabled={busy} onClick={cancel} className="text-[var(--muted)] hover:underline">
            Cancel
          </button>
          <span className="text-[var(--muted)]">Enter to save · Esc to cancel</span>
          {error && <span className="text-[var(--danger)]">{error}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className={variant === "editor" ? "mb-4" : "mt-1"}>
      {variant === "editor" && (
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      )}
      <div className={`flex flex-wrap items-center gap-2 text-xs ${variant === "editor" ? "mt-1" : ""}`}>
        {canRename && (
          <button
            type="button"
            onClick={startEdit}
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Rename
          </button>
        )}
        {success && <span className="text-[var(--accent)]">{success}</span>}
        {error && <span className="text-[var(--danger)]">{error}</span>}
      </div>
    </div>
  );
}
