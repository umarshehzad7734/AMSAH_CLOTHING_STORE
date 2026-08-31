/** Development smoke test for the quick view modal on listing pages. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];
let failures = 0;
const record = (name, ok, detail = "") => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failures++;
};

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

try {
  await page.goto(`${BASE}/shop`, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");

  const card = page.locator("article").first();
  const productName = (await card.locator("h3 a").innerText()).trim();

  // The button only appears on hover, which is the intended pointer behaviour.
  await card.hover();
  await page.waitForTimeout(400);
  const quickButton = card.getByRole("button", { name: /Quick view/i });
  record("Quick view button appears on hover", await quickButton.isVisible());

  await quickButton.click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ timeout: 15000 });
  record("Quick view opens", await dialog.isVisible());

  await page.waitForTimeout(1800);
  record(
    "Quick view shows the right product",
    await dialog.getByText(productName).first().isVisible(),
    productName,
  );
  record(
    "Quick view links to the full product page",
    await dialog.getByRole("link", { name: /View full details/i }).isVisible(),
  );

  // Validation still applies inside the modal.
  await dialog.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(900);
  record(
    "Quick view enforces size selection",
    await dialog.getByText(/Please choose a size/i).isVisible(),
  );

  // Add from the modal — it should close and the bag count should rise.
  await dialog.locator('button[aria-label^="Size "]:not([disabled])').first().click();
  await dialog.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(2500);

  const badge = await page.locator('button[aria-label*="Open bag"]').getAttribute("aria-label");
  record("Adding from quick view updates the bag", /[1-9]\d* items?/.test(badge ?? ""), badge ?? "");

  const dialogs = await page.getByRole("dialog").count();
  record("Only the cart drawer remains open", dialogs === 1, `${dialogs} dialog(s)`);

  // Escape closes the modal.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  await page.reload({ waitUntil: "networkidle" });
  const card2 = page.locator("article").nth(1);
  await card2.hover();
  await card2.getByRole("button", { name: /Quick view/i }).click();
  await page.getByRole("dialog").waitFor({ timeout: 15000 });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(600);
  record("Escape closes quick view", (await page.getByRole("dialog").count()) === 0);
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
