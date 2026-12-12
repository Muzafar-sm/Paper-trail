import { test, expect } from "@playwright/test";
import { HocuspocusProvider } from "@hocuspocus/provider";
import * as Y from "yjs";
import {
  API_URL,
  COLLAB_ADMIN,
  COLLAB_WS,
  SAMPLE_DOC,
  demoLogin,
  editor,
  ensureDemoShares,
  expectEditorHas,
  getTokenFromPage,
  openSharedDoc,
} from "./helpers";

test.beforeEach(async ({ request }) => {
  await ensureDemoShares(request);
});

test("10: unauthorized WebSocket is rejected", async () => {
  const ydoc = new Y.Doc();
  const outcomes: string[] = [];

  await new Promise<void>((resolve) => {
    const provider = new HocuspocusProvider({
      url: COLLAB_WS,
      name: SAMPLE_DOC,
      document: ydoc,
      token: "definitely-not-a-valid-jwt",
      onAuthenticationFailed: () => {
        outcomes.push("auth_failed");
        provider.destroy();
        resolve();
      },
      onClose: () => {
        outcomes.push("closed");
        if (!outcomes.includes("auth_failed")) {
          provider.destroy();
          resolve();
        }
      },
      onSynced: () => {
        outcomes.push("synced");
        provider.destroy();
        resolve();
      },
    });
    setTimeout(() => {
      outcomes.push("timeout");
      provider.destroy();
      resolve();
    }, 12_000);
  });

  expect(outcomes.includes("synced")).toBeFalsy();
  expect(outcomes.some((o) => o === "auth_failed" || o === "closed" || o === "timeout")).toBeTruthy();
  // Prefer explicit auth failure when the provider surfaces it
  if (outcomes.includes("timeout") && !outcomes.includes("auth_failed") && !outcomes.includes("closed")) {
    throw new Error(`Unauthorized WS did not fail closed: ${outcomes.join(",")}`);
  }
  ydoc.destroy();
});

test("10b: missing token cannot authorize via REST", async ({ request }) => {
  const res = await request.get(`${API_URL}/api/collab/authorize/${SAMPLE_DOC}`);
  expect(res.status()).toBe(401);
});

test("admin /admin/disconnect rejects missing or wrong secret", async ({ request }) => {
  const noSecret = await request.post(`${COLLAB_ADMIN}/admin/disconnect`, {
    data: { document_id: SAMPLE_DOC, user_id: "22222222-2222-2222-2222-222222222222" },
  });
  expect(noSecret.status()).toBe(401);

  const badSecret = await request.post(`${COLLAB_ADMIN}/admin/disconnect`, {
    headers: { "X-Internal-Secret": "wrong-secret" },
    data: { document_id: SAMPLE_DOC, user_id: "22222222-2222-2222-2222-222222222222" },
  });
  expect(badSecret.status()).toBe(401);

  const health = await request.get(`${COLLAB_ADMIN}/health`);
  expect(health.ok()).toBeTruthy();
});

test("11b: viewer JWT connects read-only — Yjs writes do not land for editors", async ({
  browser,
}) => {
  const stamp = Date.now();
  const smuggle = `WS-VIEWER-SMUGGLE-${stamp}`;

  const aliceCtx = await browser.newContext();
  const carolCtx = await browser.newContext();
  const alice = await aliceCtx.newPage();
  const carol = await carolCtx.newPage();
  await demoLogin(alice, "Continue as Alice");
  await demoLogin(carol, "Continue as Carol");
  await openSharedDoc(alice);
  await openSharedDoc(carol);

  const carolToken = await getTokenFromPage(carol);
  expect(carolToken).toBeTruthy();

  // Separate provider as Carol — try to write even if UI is read-only
  const ydoc = new Y.Doc();
  const provider = new HocuspocusProvider({
    url: COLLAB_WS,
    name: SAMPLE_DOC,
    document: ydoc,
    token: carolToken,
  });

  await expect
    .poll(() => provider.status === "connected" || provider.isSynced, { timeout: 15_000 })
    .toBeTruthy();

  // Attempt a direct Yjs insert into the Tiptap XmlFragment (bypassing UI)
  await expect.poll(() => provider.isSynced, { timeout: 15_000 }).toBeTruthy();
  const fragment = ydoc.getXmlFragment("default");
  const paragraph = new Y.XmlElement("paragraph");
  const text = new Y.XmlText();
  text.insert(0, smuggle);
  paragraph.insert(0, [text]);
  fragment.insert(0, [paragraph]);
  await alice.waitForTimeout(3_500);

  await expect(editor(alice)).not.toContainText(smuggle);

  provider.destroy();
  ydoc.destroy();
  await aliceCtx.close();
  await carolCtx.close();
});
