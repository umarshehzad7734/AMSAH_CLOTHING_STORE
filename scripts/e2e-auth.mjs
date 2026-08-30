/** Development smoke test for registration, sign in and the account area. */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];
let failures = 0;
const record = (name, ok, detail = "") => {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failures++;
};

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const unique = Date.now();
const email = `test-${unique}@example.com`;
const password = "TestPass123";

try {
  // Protected route redirects a signed-out visitor.
  await page.goto(`${BASE}/account`, { waitUntil: "domcontentloaded" });
  record("Account redirects when signed out", page.url().includes("/login"), page.url());

  // --- Register -----------------------------------------------------------
  await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });

  // Weak password must be rejected.
  await page.fill("#name", "Test Customer");
  await page.fill("#email", email);
  await page.fill("#password", "abc");
  await page.fill("#confirmPassword", "abc");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForTimeout(1200);
  record("Weak password rejected", await page.getByText(/at least 8 characters/i).first().isVisible());

  // Mismatched confirmation must be rejected.
  await page.fill("#password", password);
  await page.fill("#confirmPassword", "Different123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForTimeout(1200);
  record("Password mismatch rejected", await page.getByText(/do not match/i).first().isVisible());

  // Valid registration signs the customer in. Passwords are deliberately not
  // echoed back after a failed submit, so both fields are retyped.
  record(
    "Name is preserved after a failed submit",
    (await page.inputValue("#name")) === "Test Customer",
  );
  await page.fill("#password", password);
  await page.fill("#confirmPassword", password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/account", { timeout: 20000 });
  record("Registration signs the customer in", page.url().includes("/account"));

  // --- Add to bag while signed in, then verify persistence ----------------
  await page.goto(`${BASE}/products/sahar-printed-kurti`, { waitUntil: "domcontentloaded" });
  await page.locator('button[aria-label^="Size "]:not([disabled])').first().click();
  await page.getByRole("button", { name: /Add to bag/i }).click();
  await page.waitForTimeout(1800);

  // Wishlist persists to the account for signed-in customers.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: /Save to wishlist/i }).first().click();
  await page.waitForTimeout(1200);
  await page.goto(`${BASE}/wishlist`, { waitUntil: "domcontentloaded" });
  record("Wishlist persists for a signed-in customer", (await page.locator("article").count()) > 0);

  // --- Address ------------------------------------------------------------
  await page.goto(`${BASE}/account/addresses`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Add your first address|Add address/ }).first().click();
  await page.waitForTimeout(600);
  const dialog = page.getByRole("dialog");
  await dialog.locator("#fullName").fill("Test Customer");
  await dialog.locator("#phone").fill("0300 1234567");
  await dialog.locator("#line1").fill("House 1, Street 2, Test Block");
  await dialog.locator("#city").fill("Karachi");
  await dialog.locator("#province").selectOption("Sindh");
  await dialog.getByRole("button", { name: /Save address/i }).click();
  await page.waitForTimeout(2200);
  await page.goto(`${BASE}/account/addresses`, { waitUntil: "domcontentloaded" });
  record("Address saves", await page.getByText(/House 1, Street 2/).first().isVisible());

  // --- Profile update ------------------------------------------------------
  await page.goto(`${BASE}/account/settings`, { waitUntil: "domcontentloaded" });
  await page.fill("#profile-name", "Updated Name");
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.waitForTimeout(1800);
  record("Profile updates", await page.getByText(/details have been saved/i).isVisible());

  // --- Sign out then sign back in -----------------------------------------
  await page.goto(`${BASE}/account`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await page.waitForURL(`${BASE}/`, { timeout: 20000 });
  record("Sign out returns to the homepage", page.url() === `${BASE}/`);

  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.fill("#email", email);
  await page.fill("#password", "WrongPass123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForTimeout(1800);
  record("Wrong password is rejected", await page.getByText(/not correct/i).isVisible());

  await page.fill("#password", password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/account", { timeout: 20000 });
  record("Sign in works", page.url().includes("/account"));

  // Cart survived the sign-out / sign-in round trip.
  await page.goto(`${BASE}/cart`, { waitUntil: "domcontentloaded" });
  record("Cart persists across sessions", await page.getByText(/Sahar Printed Kurti/i).first().isVisible());

  // --- Admin route is closed to customers ---------------------------------
  await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
  record("Customers cannot reach /admin", !page.url().includes("/admin"), page.url());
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
