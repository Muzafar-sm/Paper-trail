import { expect, type APIRequestContext, type Browser, type Page } from "@playwright/test";

export const SAMPLE_DOC = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
export const BOB_ID = "22222222-2222-2222-2222-222222222222";
export const CAROL_ID = "33333333-3333-3333-3333-333333333333";
export const API_URL = process.env.VITE_API_URL || "http://127.0.0.1:8000";
export const COLLAB_WS = process.env.VITE_COLLAB_URL || "ws://127.0.0.1:1234";
export const COLLAB_ADMIN = process.env.COLLAB_ADMIN_URL || "http://127.0.0.1:1235";

/** Ensure seeded Alice/Bob/Carol shares exist (idempotent). */
export async function ensureDemoShares(request: APIRequestContext) {
  const login = await request.post(`${API_URL}/api/auth/demo`, {
    data: { account: "alice" },
  });
  expect(login.ok()).toBeTruthy();
  const { access_token } = await login.json();
  const headers = { Authorization: `Bearer ${access_token}` };

  for (const [user_id, permission] of [
    [BOB_ID, "edit"],
    [CAROL_ID, "view"],
  ] as const) {
    const res = await request.post(`${API_URL}/api/documents/${SAMPLE_DOC}/shares`, {
      headers,
      data: { user_id, permission },
    });
    // create upserts existing shares (200/201)
    expect(res.ok()).toBeTruthy();
  }
}

export async function demoLogin(page: Page, label: string) {
  await page.goto("/signin");
  await page.getByRole("button", { name: new RegExp(label) }).click();
  await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible({ timeout: 15_000 });
}

export async function openSharedDoc(page: Page) {
  await page.goto(`/documents/${SAMPLE_DOC}`);
  // exact: true — "Connecting" must not match "Connected"
  await expect(page.getByText("Connected", { exact: true }).first()).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.locator(".ProseMirror")).toBeVisible({ timeout: 15_000 });
}

export async function openTwoUsers(browser: Browser, aLabel: string, bLabel: string) {
  const aCtx = await browser.newContext();
  const bCtx = await browser.newContext();
  const a = await aCtx.newPage();
  const b = await bCtx.newPage();
  await demoLogin(a, aLabel);
  await demoLogin(b, bLabel);
  await openSharedDoc(a);
  await openSharedDoc(b);
  return { a, b, aCtx, bCtx };
}

export function editor(page: Page) {
  return page.locator(".ProseMirror");
}

/** Append text at end of the collaborative doc. */
export async function appendInEditor(page: Page, text: string) {
  const el = editor(page);
  await el.click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.press("Enter");
  await page.keyboard.type(text, { delay: 15 });
}

/** Type at the very start of the document. */
export async function prependInEditor(page: Page, text: string) {
  const el = editor(page);
  await el.click();
  await page.keyboard.press("ControlOrMeta+Home");
  await page.keyboard.type(text, { delay: 15 });
  await page.keyboard.press("Enter");
}

export async function expectEditorHas(page: Page, text: string, timeout = 20_000) {
  await expect(editor(page)).toContainText(text, { timeout });
}

/** Document text without collaboration caret chrome (labels leak into innerText). */
export async function editorPlainText(page: Page): Promise<string> {
  return editor(page).evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone
      .querySelectorAll(
        ".collaboration-carets__caret, .collaboration-carets__label, .ProseMirror-yjs-cursor, .ProseMirror-widget",
      )
      .forEach((n) => n.remove());
    return (clone.innerText || "").replace(/\s+/g, " ").trim();
  });
}

export async function waitForPresence(page: Page, name: string) {
  await expect(page.locator(`[title="${name}"]`).first()).toBeVisible({ timeout: 20_000 });
}

export async function getTokenFromPage(page: Page): Promise<string> {
  return page.evaluate(() => localStorage.getItem("papertrail_token") || "");
}
