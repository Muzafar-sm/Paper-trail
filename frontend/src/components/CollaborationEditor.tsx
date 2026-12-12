import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import * as Y from "yjs";
import { colorForUserId } from "../collab/colors";
import type { AwarenessUser, ConnectionStatus } from "../collab/types";
import { PresenceHeader } from "./PresenceHeader";

interface Props {
  documentId: string;
  token: string;
  userId: string;
  displayName: string;
  canEdit: boolean;
  onAccessRevoked?: () => void;
  onStatusChange?: (status: ConnectionStatus) => void;
}

const COLLAB_URL = import.meta.env.VITE_COLLAB_URL || "ws://localhost:1234";

export function CollaborationEditor({
  documentId,
  token,
  userId,
  displayName,
  canEdit,
  onAccessRevoked,
  onStatusChange,
}: Props) {
  const [session, setSession] = useState<{ ydoc: Y.Doc; provider: HocuspocusProvider } | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("Connecting");
  const [collaborators, setCollaborators] = useState<AwarenessUser[]>([]);
  const onAccessRevokedRef = useRef(onAccessRevoked);
  const onStatusChangeRef = useRef(onStatusChange);
  onAccessRevokedRef.current = onAccessRevoked;
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    const ydoc = new Y.Doc();
    const provider = new HocuspocusProvider({
      url: COLLAB_URL,
      name: documentId,
      document: ydoc,
      token,
    });

    provider.setAwarenessField("user", {
      userId,
      name: displayName,
      color: colorForUserId(userId),
    });

    const applyStatus = (s: string) => {
      let next: ConnectionStatus = "Connecting";
      if (s === "connected") next = "Connected";
      else if (s === "connecting") next = "Connecting";
      else if (s === "disconnected") next = "Offline";
      else next = "Reconnecting";
      setStatus(next);
      onStatusChangeRef.current?.(next);
    };

    const onStatus = ({ status: s }: { status: string }) => applyStatus(s);
    const onSynced = ({ state }: { state: boolean }) => {
      if (state) applyStatus("connected");
    };
    const markRevoked = () => {
      onAccessRevokedRef.current?.();
      applyStatus("disconnected");
      try {
        provider.disconnect();
      } catch {
        /* ignore */
      }
    };

    const onClose = (event: { event?: CloseEvent }) => {
      const reason = String(event?.event?.reason || "");
      const code = event?.event?.code;
    
      console.error("[Collaboration] WebSocket closed:", {
        code,
        reason,
        documentId,
        userId,
      });
    
      if (
        reason.toLowerCase().includes("access_revoked") ||
        reason.toLowerCase().includes("access revoked") ||
        code === 4403
      ) {
        markRevoked();
      }
    };
    
    const onAuthFailed = (event: unknown) => {
      console.error("[Collaboration] Authentication failed:", event);
    
      applyStatus("disconnected");
    };
    const onOffline = () => applyStatus("disconnected");
    const onAwareness = () => {
      const states = provider.awareness?.getStates() || new Map();
      const users: AwarenessUser[] = [];
      states.forEach((value, clientId) => {
        const u = (value as { user?: Partial<AwarenessUser> }).user;
        if (!u?.name) return;
        users.push({
          userId: u.userId || `client-${clientId}`,
          name: u.name,
          color: u.color || colorForUserId(String(clientId)),
        });
      });
      setCollaborators([...new Map(users.map((u) => [u.userId, u])).values()]);
    };

    provider.on("status", onStatus);
    provider.on("synced", onSynced);
    provider.on("close", onClose);
    provider.on("disconnect", onOffline);
    provider.on("authenticationFailed", onAuthFailed);
    provider.on("awarenessChange", onAwareness);
    provider.awareness?.on("change", onAwareness);
    provider.awareness?.on("update", onAwareness);

    if (provider.isSynced || provider.status === "connected") applyStatus("connected");
    else applyStatus(provider.status || "connecting");
    onAwareness();
    setSession({ ydoc, provider });

    return () => {
      provider.off("status", onStatus);
      provider.off("synced", onSynced);
      provider.off("close", onClose);
      provider.off("disconnect", onOffline);
      provider.off("authenticationFailed", onAuthFailed);
      provider.off("awarenessChange", onAwareness);
      provider.awareness?.off("change", onAwareness);
      provider.awareness?.off("update", onAwareness);
      provider.destroy();
      ydoc.destroy();
      setSession(null);
      setCollaborators([]);
      setStatus("Connecting");
    };
  }, [documentId, token, userId, displayName]);

  if (!session) {
    return <p className="text-sm text-[var(--muted)]">Starting collaborative editor…</p>;
  }

  return (
    <CollaborativeEditorSurface
      ydoc={session.ydoc}
      provider={session.provider}
      status={status}
      collaborators={collaborators}
      canEdit={canEdit}
      userId={userId}
      displayName={displayName}
    />
  );
}

function CollaborativeEditorSurface({
  ydoc,
  provider,
  status,
  collaborators,
  canEdit,
  userId,
  displayName,
}: {
  ydoc: Y.Doc;
  provider: HocuspocusProvider;
  status: ConnectionStatus;
  collaborators: AwarenessUser[];
  canEdit: boolean;
  userId: string;
  displayName: string;
}) {
  const [, setTick] = useState(0);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          undoRedo: false,
          heading: { levels: [1, 2, 3] },
        }),
        Collaboration.configure({ document: ydoc }),
        CollaborationCaret.configure({
          provider,
          user: {
            name: displayName,
            color: colorForUserId(userId),
            userId,
          },
        }),
      ],
      editable: canEdit,
      immediatelyRender: false,
    },
    [ydoc, provider, canEdit, displayName, userId],
  );

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(canEdit);
  }, [editor, canEdit]);

  useEffect(() => {
    // Keep userId on awareness after CollaborationCaret writes its user field.
    provider.setAwarenessField("user", {
      userId,
      name: displayName,
      color: colorForUserId(userId),
    });
  }, [provider, editor, userId, displayName]);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setTick((n) => n + 1);
    editor.on("selectionUpdate", bump);
    editor.on("transaction", bump);
    return () => {
      editor.off("selectionUpdate", bump);
      editor.off("transaction", bump);
    };
  }, [editor]);

  if (!editor) {
    return <p className="text-sm text-[var(--muted)]">Starting collaborative editor…</p>;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-2">
        <PresenceHeader status={status} collaborators={collaborators} syncLabel="CRDT sync" />
      </div>

      {canEdit && (
        <div className="editor-toolbar mb-3 flex flex-wrap items-center gap-1 border-b border-[var(--line)] pb-2">
          <ToolbarButton
            label="Bold"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          />
          <ToolbarButton
            label="Italic"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          />
          <ToolbarButton
            label="Underline"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          />
          <ToolbarDivider />
          <ToolbarButton
            label="H1"
            active={editor.isActive("heading", { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          />
          <ToolbarButton
            label="H2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <ToolbarButton
            label="H3"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          />
          <ToolbarDivider />
          <ToolbarButton
            label="Bulleted List"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          />
          <ToolbarButton
            label="Numbered List"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          />
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}

function ToolbarDivider() {
  return <span className="mx-1 hidden h-5 w-px bg-[var(--line)] sm:inline-block" aria-hidden />;
}

function ToolbarButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  function handleMouseDown(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
  }

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onMouseDown={handleMouseDown}
      onClick={onClick}
      className={`toolbar-btn inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent)] active:scale-[0.98] ${
        active
          ? "bg-[var(--toolbar-active)] text-[var(--accent)]"
          : "bg-transparent text-[var(--muted)] hover:bg-[var(--paper-2)] hover:text-[var(--ink)]"
      }`}
    >
      {label === "Bold" ? (
        <span className="font-bold">B</span>
      ) : label === "Italic" ? (
        <span className="italic">I</span>
      ) : label === "Underline" ? (
        <span className="underline">U</span>
      ) : (
        label
      )}
    </button>
  );
}
