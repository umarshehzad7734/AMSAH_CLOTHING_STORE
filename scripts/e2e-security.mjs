/**
 * Development checks for the protections that are easy to regress silently:
 * order-confirmation access control and brute-force throttling.
 */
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
const errors = [];

try {
  // --- Place an order as a guest ------------------------------------------
  const buyerCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const buyer = await buyerCtx.newPage();
  buyer.on("pageerror", (e) => errors.push(String(e)));

  await settle(buyer, "/products/sahar-printed-kurti");
  await buyer.locator('button[aria-label^="Size "]:not([disabled])').first().click();
  await buyer.getByRole("button", { name: /Add to bag/i }).click();
  await buyer.waitForTimeout(1800);
  await buyer.keyboard.press("Escape");

  await settle(buyer, "/checkout");
  await buyer.fill("#customerName", "Privacy Test");
  await buyer.fill("#customerPhone", "0300 7654321");
  await buyer.fill("#customerEmail", `privacy-${Date.now()}@example.com`);
  await buyer.fill("#line1", "House 3, Private Street");
  await buyer.fill("#city", "Karachi");
  await buyer.selectOption("#province", "Sindh");
  await buyer.getByRole("button", { name: "Place order" }).click();
  await buyer.waitForURL("**/order-confirmation/**", { timeout: 30000 });
  await buyer.waitForLoadState("networkidle");

  const orderUrl = buyer.url();
  const orderNumber = orderUrl.split("/").pop() ?? "";
  record("Buyer sees their own confirmation", await buyer.getByText(orderNumber).first().isVisible());
  record(
    "Confirmation shows the delivery address to the buyer",
    await buyer.getByText(/House 3, Private Street/).isVisible(),
  );
  await buyerCtx.close();

  // --- A different browser must not see it --------------------------------
  const snoopCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const snoop = await snoopCtx.newPage();
  await snoop.goto(orderUrl, { waitUntil: "domcontentloaded" });
  await snoop.waitForLoadState("networkidle");

  record(
    "Another browser is redirected away from the confirmation",
    snoop.url().includes("/track-order"),
    snoop.url(),
  );
  record(
    "Another browser cannot see the address",
    (await snoop.getByText(/House 3, Private Street/).count()) === 0,
  );
  record(
    "Redirect prefills the order number for tracking",
    (await snoop.inputValue("#orderNumber")) === orderNumber,
  );
  await snoopCtx.close();

  // --- Sign-in throttling --------------------------------------------------
  const attackCtx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const attacker = await attackCtx.newPage();
  const target = `throttle-${Date.now()}@example.com`;

  await settle(attacker, "/login");
  let throttled = false;
  for (let attempt = 1; attempt <= 10; attempt++) {
    await attacker.fill("#email", target);
    await attacker.fill("#password", `WrongGuess${attempt}`);
    await attacker.getByRole("button", { name: "Sign in" }).click();
    await attacker.waitForTimeout(700);
    if (await attacker.getByText(/Too many sign-in attempts/i).isVisible()) {
      throttled = true;
      record("Sign-in is throttled after repeated failures", true, `after ${attempt} attempts`);
      break;
    }
  }
  if (!throttled) record("Sign-in is throttled after repeated failures", false, "never throttled");

  await attackCtx.close();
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
