/** Development smoke test for the checkout, order and tracking journey. */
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

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const email = `checkout-${Date.now()}@example.com`;
let orderNumber = "";

try {
  // Empty bag should not reach checkout.
  await settle(page, "/checkout");
  record("Empty bag redirects away from checkout", page.url().includes("/cart"), page.url());

  // --- Add two items as a guest -------------------------------------------
  for (const slug of ["sahar-printed-kurti", "hamza-kurta-shalwar-set"]) {
    await settle(page, `/products/${slug}`);
    await page.locator('button[aria-label^="Size "]:not([disabled])').first().click();
    await page.getByRole("button", { name: /Add to bag/i }).click();
    await page.waitForTimeout(1600);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  }

  await settle(page, "/checkout");
  record("Checkout loads with items", await page.getByText("Order summary").first().isVisible());

  // --- Validation ----------------------------------------------------------
  await page.getByRole("button", { name: "Place order" }).click();
  await page.waitForTimeout(1500);
  record(
    "Checkout blocks an incomplete form",
    await page.getByText(/check the highlighted fields/i).isVisible(),
  );

  // --- Coupon --------------------------------------------------------------
  await page.fill("#coupon", "NOTAREALCODE");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.waitForTimeout(1500);
  record("Invalid coupon is rejected", await page.getByText(/not recognised/i).isVisible());

  await page.fill("#coupon", "EXPIRED5");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.waitForTimeout(1500);
  record("Expired coupon is rejected", await page.getByText(/has expired/i).isVisible());

  await page.fill("#coupon", "WELCOME10");
  await page.getByRole("button", { name: "Apply" }).click();
  await page.waitForTimeout(1500);
  record("Valid coupon applies", await page.getByText(/WELCOME10 applied/i).isVisible());

  // --- Fill and place ------------------------------------------------------
  await page.fill("#customerName", "Guest Buyer");
  await page.fill("#customerPhone", "0300 1234567");
  await page.fill("#customerEmail", email);
  await page.fill("#line1", "House 9, Street 5, Sample Block");
  await page.fill("#city", "Lahore");
  await page.selectOption("#province", "Punjab");

  const codVisible = await page.getByText("Cash on Delivery").isVisible();
  record("Cash on Delivery is offered", codVisible);

  await page.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL("**/order-confirmation/**", { timeout: 30000 });
  orderNumber = page.url().split("/").pop() ?? "";
  record("Order is placed", orderNumber.startsWith("AMS-"), orderNumber);

  await page.waitForLoadState("networkidle");
  record("Confirmation shows the order number", await page.getByText(orderNumber).first().isVisible());
  record("Confirmation shows next steps", await page.getByText(/What happens next/i).isVisible());

  // --- Cart emptied --------------------------------------------------------
  await settle(page, "/cart");
  record("Bag is emptied after ordering", await page.getByText(/Your bag is empty/i).isVisible());

  // --- Tracking ------------------------------------------------------------
  await settle(page, "/track-order");
  await page.fill("#orderNumber", orderNumber);
  await page.fill("#email", "wrong@example.com");
  await page.getByRole("button", { name: "Track order" }).click();
  await page.waitForTimeout(1800);
  record("Wrong email cannot read the order", await page.getByText(/could not find an order/i).isVisible());

  await page.fill("#email", email);
  await page.getByRole("button", { name: "Track order" }).click();
  await page.waitForTimeout(1800);
  record("Tracking finds the order", await page.getByText(`Order ${orderNumber}`).isVisible());
  record("Tracking shows the status timeline", await page.getByText(/Order placed/i).first().isVisible());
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
