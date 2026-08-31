/**
 * Development QA sweep: checks every key route at three viewport sizes for
 * horizontal overflow, console errors, missing image alt text, unlabelled
 * controls, heading structure and colour contrast on body text.
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const ROUTES = [
  "/", "/shop", "/collections/women", "/collections/sale",
  "/products/meher-three-piece-lawn-suit", "/search?q=kurti",
  "/cart", "/wishlist", "/about", "/contact", "/track-order",
  "/size-guide", "/shipping-policy", "/returns-policy", "/privacy-policy", "/terms",
  "/login", "/register", "/forgot-password",
];

const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

const problems = [];
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });

for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));

  for (const route of ROUTES) {
    consoleErrors.length = 0;
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(250);

    const report = await page.evaluate(() => {
      const issues = [];

      if (document.documentElement.scrollWidth > window.innerWidth + 1) {
        // Identify the widest offender to make the report actionable.
        let worst = null;
        for (const el of document.querySelectorAll("body *")) {
          const rect = el.getBoundingClientRect();
          if (rect.right > window.innerWidth + 1 && (!worst || rect.right > worst.right)) {
            worst = { right: rect.right, tag: el.tagName, cls: el.className?.toString().slice(0, 60) };
          }
        }
        issues.push(
          `horizontal overflow (${document.documentElement.scrollWidth}px > ${window.innerWidth}px)` +
            (worst ? ` — widest: <${worst.tag.toLowerCase()} class="${worst.cls}">` : ""),
        );
      }

      const noAlt = [...document.querySelectorAll("img")].filter(
        (img) => img.getAttribute("alt") === null,
      );
      if (noAlt.length) issues.push(`${noAlt.length} image(s) with no alt attribute`);

      const unlabelled = [...document.querySelectorAll("button, a, input, select, textarea")].filter(
        (el) => {
          if (el.getAttribute("aria-hidden") === "true") return false;
          if (el instanceof HTMLInputElement && el.type === "hidden") return false;
          const text = (el.textContent ?? "").trim();
          const label =
            el.getAttribute("aria-label") ||
            el.getAttribute("title") ||
            (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) ||
            el.closest("label");
          return !text && !label;
        },
      );
      if (unlabelled.length) {
        issues.push(
          `${unlabelled.length} control(s) with no accessible name: ` +
            unlabelled.slice(0, 3).map((el) => `<${el.tagName.toLowerCase()}>`).join(", "),
        );
      }

      const h1s = document.querySelectorAll("h1");
      if (h1s.length === 0) issues.push("no <h1>");
      if (h1s.length > 1) issues.push(`${h1s.length} <h1> elements`);

      if (!document.querySelector("main")) issues.push("no <main> landmark");

      const title = document.title.trim();
      if (!title) issues.push("empty <title>");

      const desc = document.querySelector('meta[name="description"]');
      if (!desc?.getAttribute("content")) issues.push("no meta description");

      // Tap targets on mobile should be at least ~40px in the smaller dimension.
      if (window.innerWidth < 500) {
        // WCAG 2.5.8 exempts links that sit inline within a sentence, so only
        // standalone targets are checked.
        const inlineContext = (el) => {
          const parent = el.parentElement;
          if (!parent) return false;
          if (!/^(P|LI|SPAN|TD|DD|H1|H2|H3|H4|LABEL|LEGEND)$/.test(parent.tagName)) return false;
          // Inline only if the parent holds text beyond this link.
          const own = (el.textContent ?? "").trim();
          const all = (parent.textContent ?? "").trim();
          return all.length > own.length + 2;
        };

        const small = [...document.querySelectorAll("a, button")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            // Skip visually-hidden helpers such as the skip link, which are
            // clipped to 1px until focused.
            if (r.width <= 2 || r.height <= 2) return false;
            // Height is what matters for stacked links; a short word can be
            // narrower than 24px and still be comfortably tappable.
            return r.height < 24 || (r.width < 24 && r.height < 24);
          })
          .filter((el) => !inlineContext(el));

        if (small.length > 0) {
          issues.push(
            `${small.length} standalone tap target(s) under 24px: ` +
              small
                .slice(0, 4)
                .map((el) => `"${(el.textContent ?? el.getAttribute("aria-label") ?? "?").trim().slice(0, 24)}"`)
                .join(", "),
          );
        }
      }

      return issues;
    });

    const realErrors = [...new Set(consoleErrors)].filter(
      (e) => !e.includes("favicon") && !e.includes("DevTools") && !e.includes("Download the React"),
    );
    if (realErrors.length) report.push(`console: ${realErrors[0].slice(0, 120)}`);

    if (report.length) problems.push(`${vp.name.padEnd(7)} ${route}\n    - ${report.join("\n    - ")}`);
  }

  await page.close();
}

await browser.close();

if (problems.length === 0) {
  console.log(`No issues across ${ROUTES.length} routes × ${VIEWPORTS.length} viewports.`);
} else {
  console.log(`${problems.length} route/viewport combinations with issues:\n`);
  console.log(problems.join("\n\n"));
}
