/** Development smoke test for writing, editing and moderating reviews. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CUSTOMER_EMAIL = process.env.SEED_CUSTOMER_EMAIL ?? "customer@amsah.example";
const CUSTOMER_PASSWORD = process.env.SEED_CUSTOMER_PASSWORD ?? "Customer@12345";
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

/** The reviews panel opens by default when a product already has reviews. */
async function openReviews(page) {
  const panel = page.locator("#panel-reviews");
  if (!(await panel.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: /^Reviews/ }).click();
    await page.waitForTimeout(500);
  }
  await panel.waitFor({ state: "visible", timeout: 10000 });
}

async function signIn(page, email, password) {
  await settle(page, "/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(account|admin)/, { timeout: 25000 });
}

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const errors = [];

// A product the seed customer has received, and one they have not.
const REVIEWED = "/products/amal-cotton-frock";
const NOT_PURCHASED = "/products/zoya-co-ord-set";

try {
  // --- Guest ---------------------------------------------------------------
  const guest = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const guestPage = await guest.newPage();
  guestPage.on("pageerror", (e) => errors.push(String(e)));
  guestPage.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await settle(guestPage, REVIEWED);
  record(
    "Existing reviews are visible to guests",
    await guestPage.getByText(/Held up to a toddler/i).isVisible(),
  );
  record(
    "Aggregate rating shows on the product page",
    await guestPage.getByText(/1 review/).first().isVisible(),
  );
  record(
    "Guests are prompted to sign in to review",
    await guestPage.getByRole("link", { name: /Sign in to review/i }).isVisible(),
  );
  await guest.close();

  // --- Customer ------------------------------------------------------------
  const customer = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await customer.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await signIn(page, CUSTOMER_EMAIL, CUSTOMER_PASSWORD);

  // Cannot review something they have not received.
  await settle(page, NOT_PURCHASED);
  await openReviews(page);
  record(
    "Cannot review a product that was not delivered",
    await page.getByText(/Only customers who have received/i).isVisible(),
  );

  // Can edit the review they already left.
  await settle(page, REVIEWED);
  await openReviews(page);
  record(
    "Own review is recognised",
    await page.getByText(/You reviewed this product/i).isVisible(),
  );

  await page.getByRole("button", { name: /Edit your review/i }).click();
  await page.waitForTimeout(400);

  // Validation: too short a body is rejected.
  await page.fill("#review-body", "short");
  await page.getByRole("button", { name: /Update review/i }).click();
  await page.waitForTimeout(1500);
  record(
    "Short review body is rejected",
    await page.getByText(/at least a sentence/i).isVisible(),
  );

  const newBody = `Updated by the review smoke test at ${Date.now()}.`;
  await page.fill("#review-body", newBody);
  await page.getByRole("button", { name: /Update review/i }).click();
  await page.waitForTimeout(2000);
  record("Review updates", await page.getByText(/Review saved/i).isVisible());

  await settle(page, REVIEWED);
  await openReviews(page);
  record("Updated text appears on the page", await page.getByText(newBody).isVisible());

  // The account area lists reviewable products and written reviews.
  await settle(page, "/account/reviews");
  record(
    "Account lists the customer's reviews",
    await page.getByText(/Your reviews/i).isVisible(),
  );
  record(
    "Account lists products awaiting a review",
    await page.getByText(/Waiting for your review/i).isVisible(),
  );

  await customer.close();

  // --- Admin moderation ----------------------------------------------------
  const adminCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const admin = await adminCtx.newPage();
  admin.on("pageerror", (e) => errors.push(String(e)));
  admin.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  await signIn(admin, ADMIN_EMAIL, ADMIN_PASSWORD);
  await settle(admin, "/admin/reviews");
  record("Admin sees reviews", (await admin.getByText(/Published/).count()) > 0);

  // Hiding a review takes it off the storefront.
  await admin.getByRole("button", { name: "Hide" }).first().click();
  await admin.waitForTimeout(2200);
  record("Review can be hidden", await admin.getByText(/Review hidden/i).isVisible());

  await settle(admin, "/admin/reviews?filter=pending");
  const hiddenCount = await admin.getByText("Hidden").count();
  record("Hidden filter shows it", hiddenCount > 0, `${hiddenCount} hidden`);

  await admin.getByRole("button", { name: "Publish" }).first().click();
  await admin.waitForTimeout(2200);
  record("Review can be republished", await admin.getByText(/Review published/i).isVisible());

  await adminCtx.close();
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
