/**
 * Development smoke test: drives the real storefront in a browser to confirm
 * the critical customer journey works end to end.
 *
 * Usage: node scripts/e2e-check.mjs   (with `npm run dev` already running)
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];
let failures = 0;

function record(name, ok, detail = "") {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failures++;
}

/** Routes stream behind a loading skeleton, so wait for real content. */
async function gotoAndSettle(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");
}

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(String(e)));
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));

try {
  // --- Browse -------------------------------------------------------------
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  record("Homepage loads", (await page.title()).includes("AMSAH"));

  await page.getByRole("link", { name: "Women", exact: true }).first().click();
  await page.waitForURL("**/collections/women**");
  await page.locator("article").first().waitFor({ timeout: 20000 }).catch(() => {});
  const womenCount = await page.locator("article").count();
  record("Women collection lists products", womenCount > 0, `${womenCount} cards`);

  // --- Filter -------------------------------------------------------------
  await page.getByRole("button", { name: "Filter by size M" }).first().click();
  await page.waitForTimeout(1200);
  const filteredUrl = page.url();
  record("Size filter updates the URL", filteredUrl.includes("size=M"), filteredUrl);

  // --- Sort ---------------------------------------------------------------
  await page.selectOption("#sort", "price-asc");
  await page.waitForTimeout(900);
  record("Sort updates the URL", page.url().includes("sort=price-asc"));

  // --- Search -------------------------------------------------------------
  await gotoAndSettle(page, "/search?q=kurti");
  const searchCount = await page.locator("article").count();
  record("Search returns results", searchCount > 0, `${searchCount} results`);

  await gotoAndSettle(page, "/search?q=zzzznotathing");
  const emptyShown = await page.getByText(/No products match/i).isVisible();
  record("Search shows an empty state", emptyShown);

  // --- Product page + add to cart -----------------------------------------
  await gotoAndSettle(page, "/products/areej-stitched-kurta-set");
  record("Product page loads", await page.getByRole("heading", { level: 1 }).isVisible());

  // Adding without a size should be blocked by validation.
  await page.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(500);
  const sizePrompt = await page.getByText(/Please choose a size/i).isVisible();
  record("Add to bag requires a size", sizePrompt);

  // Some size/colour combinations are deliberately out of stock in the seed
  // data, so pick the first size that is actually buyable.
  const availableSize = page.locator('button[aria-label^="Size "]:not([disabled])').first();
  const chosenSize = await availableSize.getAttribute("aria-label");
  await availableSize.click();
  await page.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(1800);

  const drawerVisible = await page.getByRole("dialog").isVisible();
  record("Cart drawer opens after adding", drawerVisible, chosenSize ?? "");

  const badge = await page.locator('button[aria-label*="Open bag"]').getAttribute("aria-label");
  record("Header bag count updates", /1 items?/.test(badge ?? ""), badge ?? "");

  // --- Quantity in the drawer ---------------------------------------------
  // Scope to the drawer: the product page has its own quantity stepper behind
  // the overlay, and clicking that one would be intercepted.
  await page.getByRole("dialog").getByRole("button", { name: "Increase quantity" }).first().click();
  await page.waitForTimeout(1500);
  const badge2 = await page.locator('button[aria-label*="Open bag"]').getAttribute("aria-label");
  record("Quantity change updates the bag", /2 items/.test(badge2 ?? ""), badge2 ?? "");

  // --- Cart page ----------------------------------------------------------
  await gotoAndSettle(page, "/cart");
  const cartHasItem = await page.getByText(/Areej Stitched Kurta Set/i).first().isVisible();
  record("Cart page shows the item", cartHasItem);

  // --- Wishlist (guest) ---------------------------------------------------
  await gotoAndSettle(page, "/products/sahar-printed-kurti");
  await page.getByRole("button", { name: /Save to wishlist/i }).first().click();
  await page.waitForTimeout(900);
  const wishBadge = await page.locator('a[aria-label*="Wishlist"]').getAttribute("aria-label");
  record("Guest wishlist saves locally", /1 items?/.test(wishBadge ?? ""), wishBadge ?? "");
} catch (error) {
  record("Unexpected error", false, String(error).split("\n")[0]);
} finally {
  const realErrors = [...new Set(consoleErrors)].filter(
    (e) => !e.includes("favicon") && !e.includes("Download the React DevTools"),
  );
  console.log(results.join("\n"));
  if (realErrors.length) console.log("\nConsole errors:\n  " + realErrors.slice(0, 6).join("\n  "));
  console.log(`\n${results.length - failures}/${results.length} checks passed`);
  await browser.close();
  process.exit(failures > 0 ? 1 : 0);
}
