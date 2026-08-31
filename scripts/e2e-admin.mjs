/** Development smoke test for the admin dashboard. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@amsah.example";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345";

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

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const stamp = Date.now();
const sku = `TEST-${stamp}`;

try {
  // --- Access control ------------------------------------------------------
  await settle(page, "/admin");
  record("Signed-out visitor is sent to admin login", page.url().includes("/admin/login"), page.url());

  // --- Sign in -------------------------------------------------------------
  await page.fill("#email", ADMIN_EMAIL);
  await page.fill("#password", ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/admin", { timeout: 25000 });
  await page.waitForLoadState("networkidle");
  record("Admin can sign in", page.url().endsWith("/admin"));
  record("Dashboard shows revenue", await page.getByText("Revenue (all time)").isVisible());
  record("Dashboard shows recent orders", await page.getByText("Recent orders").isVisible());

  // --- Create a product ----------------------------------------------------
  await settle(page, "/admin/products/new");
  await page.fill("#name", `Test Product ${stamp}`);
  await page.fill("#sku", sku);
  await page.fill("#description", "A dummy product created by the admin smoke test.");
  await page.fill("#price", "4500");
  await page.selectOption("#categoryId", { label: "Women" });
  await page.selectOption("#status", "ACTIVE");

  // Validation: a product needs at least one variant.
  await page.getByRole("button", { name: "Create product" }).click();
  await page.waitForTimeout(1500);
  record(
    "Product requires at least one variant",
    await page.getByText(/at least one size and colour/i).first().isVisible(),
  );

  await page.getByRole("button", { name: "Add variant" }).click();
  await page.getByLabel("Size for variant 1").fill("M");
  await page.getByLabel("Colour for variant 1").fill("Ivory");
  await page.getByLabel("Stock for variant 1").fill("7");
  await page.getByRole("button", { name: "Add image" }).click();
  await page.getByLabel("Image 1 path").fill("/products/sahar-printed-kurti-1.svg");
  await page.getByLabel("Image 1 alt text").fill("Test product placeholder image");

  await page.getByRole("button", { name: "Create product" }).click();
  // "**/admin/products/**" would also match the /new page we are already on,
  // so wait for the saved=1 redirect specifically.
  await page.waitForURL(/\/admin\/products\/[^/]+\?saved=1/, { timeout: 25000 });
  await page.waitForLoadState("networkidle");
  const productUrl = page.url();
  record("Product is created", productUrl.includes("saved=1"), productUrl);

  // --- It appears in the storefront ---------------------------------------
  await settle(page, `/search?q=${stamp}`);
  record("New product is findable in the store", (await page.locator("article").count()) > 0);

  // --- Edit it -------------------------------------------------------------
  await page.goto(productUrl, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");
  await page.fill("#price", "5200");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForTimeout(2500);
  await page.waitForLoadState("networkidle");
  record("Product edit saves", (await page.inputValue("#price")) === "5200");

  // --- Inventory -----------------------------------------------------------
  await settle(page, "/admin/inventory?filter=low");
  record("Inventory low-stock view loads", await page.getByText("Inventory").first().isVisible());

  // --- Orders --------------------------------------------------------------
  await settle(page, "/admin/orders");
  const orderLink = page.locator('a[href^="/admin/orders/AMS-"]').first();
  const hasOrder = (await orderLink.count()) > 0;
  record("Orders list shows orders", hasOrder);

  if (hasOrder) {
    await orderLink.click();
    await page.waitForLoadState("networkidle");
    await page.getByText("Update order status").waitFor({ timeout: 20000 }).catch(() => {});
    record("Order detail loads", await page.getByText("Update order status").isVisible());

    await page.selectOption("#status", "CONFIRMED");
    await page.fill("#trackingNumber", `TRK-${stamp}`);
    await page.fill("#courier", "TCS");
    await page.getByRole("button", { name: "Save status" }).click();
    await page.waitForTimeout(2500);
    record("Order status updates", await page.getByText(/Order updated/i).isVisible());

    await page.selectOption("#paymentStatus", "PAID");
    await page.getByRole("button", { name: "Save payment" }).click();
    await page.waitForTimeout(2500);
    record("Payment status updates", await page.getByText(/Payment updated/i).isVisible());
  }

  // --- Coupons -------------------------------------------------------------
  await settle(page, "/admin/coupons");
  await page.getByRole("button", { name: "Add coupon" }).click();
  await page.waitForTimeout(600);
  const couponDialog = page.getByRole("dialog");
  await couponDialog.locator("#code").fill(`TEST${stamp % 100000}`);
  await couponDialog.locator("#value").fill("150");
  await couponDialog.locator("#type").selectOption("PERCENTAGE");
  await couponDialog.getByRole("button", { name: "Create coupon" }).click();
  await page.waitForTimeout(1500);
  record(
    "Percentage coupon over 100 is rejected",
    await page.getByText(/cannot exceed 100/i).isVisible(),
  );

  await couponDialog.locator("#value").fill("15");
  await couponDialog.getByRole("button", { name: "Create coupon" }).click();
  await page.waitForTimeout(2500);
  await settle(page, "/admin/coupons");
  record("Coupon is created", await page.getByText(`TEST${stamp % 100000}`).first().isVisible());

  // --- Customers -----------------------------------------------------------
  await settle(page, "/admin/customers");
  record("Customers list loads", (await page.locator('a[href^="/admin/customers/"]').count()) > 0);

  // --- Clean up, which also exercises the delete paths ---------------------
  await page.goto(productUrl, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /Delete product/i }).click();
  await page.waitForTimeout(600);
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.waitForURL("**/admin/products", { timeout: 25000 });
  await page.waitForLoadState("networkidle");
  await settle(page, `/admin/products?q=${sku}`);
  record(
    "Test product is deleted",
    await page.getByText(/No products match those filters/i).isVisible(),
  );

  await settle(page, "/admin/coupons");
  const couponRow = page.locator("tr", { hasText: `TEST${stamp % 100000}` }).first();
  await couponRow.getByRole("button", { name: /^Delete / }).click();
  await page.waitForTimeout(600);
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.waitForTimeout(2500);
  await settle(page, "/admin/coupons");
  record(
    "Test coupon is deleted",
    (await page.getByText(`TEST${stamp % 100000}`).count()) === 0,
  );

  // --- Categories & settings ----------------------------------------------
  await settle(page, "/admin/categories");
  record("Categories list loads", await page.getByText("Women").first().isVisible());

  await settle(page, "/admin/settings");
  record(
    "Settings flags unconfigured values",
    await page.getByText(/Needs a real value/i).first().isVisible(),
  );
  record(
    "Settings shows which payments work",
    await page.getByText(/Cash on Delivery/i).first().isVisible(),
  );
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
