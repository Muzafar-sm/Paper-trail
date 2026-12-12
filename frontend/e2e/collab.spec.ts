import { test, expect } from "@playwright/test";
import { ensureDemoShares, openTwoUsers, waitForPresence } from "./helpers";

test.beforeEach(async ({ request }) => {
  await ensureDemoShares(request);
});

test("alice and bob see live collab connection on shared doc", async ({ browser }) => {
  const { a, b, aCtx, bCtx } = await openTwoUsers(browser, "Continue as Alice", "Continue as Bob");

  await expect(a.getByText("Connected", { exact: true }).first()).toBeVisible();
  await expect(b.getByText("Connected", { exact: true }).first()).toBeVisible();
  await waitForPresence(a, "Bob Editor");
  await waitForPresence(b, "Alice Writer");
  await expect(a.getByText(/online/i).first()).toBeVisible();
  await expect(b.getByText(/online/i).first()).toBeVisible();

  await aCtx.close();
  await bCtx.close();
});
