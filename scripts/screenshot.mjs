/** Dev-only helper: capture screenshots of routes for a quick visual check. */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const outDir = process.env.SHOT_DIR ?? "/tmp/shots";
mkdirSync(outDir, { recursive: true });

const routes = process.argv.slice(2);
if (routes.length === 0) {
  console.error("Usage: node scripts/screenshot.mjs <route> [route…]");
  process.exit(1);
}

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/opt/pw-browsers/chromium",
});
for (const vp of viewports) {
  if (process.env.ONLY && process.env.ONLY !== vp.name) continue;
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));

  for (const route of routes) {
    const url = `${BASE}${route}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    // Trigger lazy images by scrolling the full page height.
    await page.evaluate(async () => {
      await new Promise((resolve) => {
        let y = 0;
        const step = () => {
          y += window.innerHeight;
          window.scrollTo(0, y);
          if (y < document.body.scrollHeight) requestAnimationFrame(step);
          else { window.scrollTo(0, 0); resolve(); }
        };
        step();
      });
    });
    await page.waitForTimeout(600);

    const slug = route.replace(/[^a-z0-9]/gi, "_") || "home";
    const file = `${outDir}/${slug}-${vp.name}.png`;
    await page.screenshot({ path: file, fullPage: process.env.FULL !== "0" });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    console.log(`${vp.name} ${route} → ${file}${overflow ? "  ⚠ HORIZONTAL OVERFLOW" : ""}`);
  }
  if (errors.length) console.log(`  console errors (${vp.name}):`, [...new Set(errors)].slice(0, 8));
  await page.close();
}
await browser.close();
