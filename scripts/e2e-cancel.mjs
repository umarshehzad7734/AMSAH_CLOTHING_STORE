/** Development smoke test for customer-initiated order cancellation. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];
let failures = 0;
const record = (name, ok, detail = "") => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failures++;
};

async function settle(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");
}

/** Places an order as a guest and returns its number. */
async function placeOrder(page, email) {
  await settle(page, "/products/laiba-cotton-shalwar-kameez");
  const sizeLabel = await page
    .locator('button[aria-label^="Size "]:not([disabled])')
    .first()
    .getAttribute("aria-label");
  await page.locator('button[aria-label^="Size "]:not([disabled])').first().click();
  await page.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(1800);
  await page.keyboard.press("Escape");

  await settle(page, "/checkout");
  await page.fill("#customerName", "Cancel Test");
  await page.fill("#customerPhone", "0300 1112223");
  await page.fill("#customerEmail", email);
  await page.fill("#line1", "House 8, Cancel Street");
  await page.fill("#city", "Lahore");
  await page.selectOption("#province", "Punjab");
  await page.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL("**/order-confirmation/**", { timeout: 30000 });
  return { orderNumber: page.url().split("/").pop() ?? "", sizeLabel };
}

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const errors = [];

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  const email = `cancel-${Date.now()}@example.com`;
  const { orderNumber } = await placeOrder(page, email);
  record("Order placed for the cancellation test", orderNumber.startsWith("AMS-"), orderNumber);

  // Track it, and the buyer should be offered cancellation.
  await settle(page, "/track-order");
  await page.fill("#orderNumber", orderNumber);
  await page.fill("#email", email);
  await page.getByRole("button", { name: "Track order" }).click();
  await page.waitForTimeout(2200);
  record(
    "Buyer is offered cancellation on a pending order",
    await page.getByRole("button", { name: /Cancel order/i }).isVisible(),
  );

  // Someone else, in a different browser, must not be.
  const otherCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const other = await otherCtx.newPage();
  await settle(other, "/track-order");
  await other.fill("#orderNumber", orderNumber);
  await other.fill("#email", email);
  await other.getByRole("button", { name: "Track order" }).click();
  await other.waitForTimeout(2200);
  record(
    "A different browser is not offered cancellation",
    (await other.getByRole("button", { name: /Cancel order/i }).count()) === 0,
  );
  await otherCtx.close();

  // Cancel it.
  await page.getByRole("button", { name: /Cancel order/i }).click();
  await page.waitForTimeout(600);
  const dialog = page.getByRole("dialog");
  await dialog.locator("#cancel-reason").fill("Ordered the wrong size.");
  await dialog.getByRole("button", { name: /Cancel this order/i }).click();
  await page.waitForTimeout(2800);

  await settle(page, "/track-order");
  await page.fill("#orderNumber", orderNumber);
  await page.fill("#email", email);
  await page.getByRole("button", { name: "Track order" }).click();
  await page.waitForTimeout(2200);

  record("Order shows as cancelled", await page.getByText(/was cancelled/i).isVisible());
  record(
    "Cancellation is recorded in the history",
    await page.getByText(/Cancelled by the customer/i).isVisible(),
  );
  record(
    "Stock return is recorded",
    await page.getByText(/Stock returned to inventory/i).isVisible(),
  );
  record(
    "Cancellation is no longer offered",
    (await page.getByRole("button", { name: /Cancel order/i }).count()) === 0,
  );

  await ctx.close();
} catch (error) {
  record("Unexpected error", false, String(error).split("\n")[0]);
} finally {
  const real = [...new Set(errors)].filter((e) => !e.includes("favicon") && !e.includes("DevTools"));
  console.log(results.join("\n"));
  if (real.length) console.log("\nConsole errors:\n  " + real.slice(0, 6).join("\n  "));
  console.log(`\n${results.length - failures}/${results.length} checks passed`);
  await browser.close();
  process.exit(failures > 0 ? 1 : 0);
}
