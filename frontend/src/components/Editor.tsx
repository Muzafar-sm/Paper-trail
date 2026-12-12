import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

interface Props {
  content: Record<string, unknown>;
  editable: boolean;
  onChange: (json: Record<string, unknown>) => void;
  shareSlot?: ReactNode;
}

export function Editor({ content, editable, onChange, shareSlot }: Props) {
  const [, setSelectionTick] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
    ],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON() as Record<string, unknown>);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) return;
    const current = JSON.stringify(editor.getJSON());
    const next = JSON.stringify(content);
    if (current !== next) {
      editor.commands.setContent(content);
    }
  }, [editor, content]);

  useEffect(() => {
    if (!editor) return;
    const bump = () => setSelectionTick((n) => n + 1);
    editor.on("selectionUpdate", bump);
    editor.on("transaction", bump);
    return () => {
      editor.off("selectionUpdate", bump);
      editor.off("transaction", bump);
    };
  }, [editor]);

  if (!editor) return null;

  return (
    <div>
      {editable && (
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
          {shareSlot && <div className="ml-auto flex items-center">{shareSlot}</div>}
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
    // Keep editor selection when clicking toolbar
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
