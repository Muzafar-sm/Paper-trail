import test from "node:test";
import assert from "node:assert/strict";
import * as Y from "yjs";
import { encodeStateFromTiptapJson, tiptapJsonFromYDoc, applyBinaryUpdate } from "../src/seed.js";

test("seed from tip tap json and roundtrip", () => {
  const content = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Hello collab" }],
      },
    ],
  };
  const update = encodeStateFromTiptapJson(content);
  assert.ok(update.byteLength > 0);

  const ydoc = new Y.Doc();
  applyBinaryUpdate(ydoc, update);
  const json = tiptapJsonFromYDoc(ydoc);
  assert.equal(json.type, "doc");
  const text = JSON.stringify(json);
  assert.match(text, /Hello collab/);
});
