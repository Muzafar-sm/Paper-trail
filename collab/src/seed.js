import * as Y from "yjs";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { prosemirrorJSONToYDoc, yDocToProsemirrorJSON } from "y-prosemirror";

// Underline is optional in seed schema; marks unknown to schema are dropped.
const schema = getSchema([StarterKit.configure({ undoRedo: false })]);

export function encodeStateFromTiptapJson(content) {
  const json = content && content.type === "doc" ? content : { type: "doc", content: [{ type: "paragraph" }] };
  const ydoc = prosemirrorJSONToYDoc(schema, json, "default");
  return Y.encodeStateAsUpdate(ydoc);
}

export function tiptapJsonFromYDoc(ydoc) {
  try {
    return yDocToProsemirrorJSON(ydoc, "default");
  } catch {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
}

export function applyBinaryUpdate(ydoc, bytes) {
  if (bytes && bytes.byteLength) {
    Y.applyUpdate(ydoc, bytes);
  }
}
