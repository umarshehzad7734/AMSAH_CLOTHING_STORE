/**
 * Generates the PLACEHOLDER imagery the store ships with — logo, product
 * shots, category tiles and banners — as lightweight SVG files.
 *
 * These are deliberately abstract textile-style graphics, not photographs, and
 * every one is watermarked "placeholder". Replace the files in `public/`
 * with real AMSAH photography and the site picks them up with no code changes.
 *
 * Run with:  node scripts/generate-placeholders.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = join(root, "public");

const write = (relPath, contents) => {
  const full = join(pub, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, contents.trim() + "\n", "utf8");
};

// AMSAH palette
const P = {
  ivory: "#F8F5F0",
  ivoryDeep: "#F1ECE4",
  white: "#FFFFFF",
  taupe: "#D8CEC2",
  taupeLight: "#E8E1D8",
  rose: "#C9A6A0",
  roseSoft: "#E3CFCB",
  espresso: "#332B28",
  gold: "#B89B5E",
  goldSoft: "#E7DCC2",
  charcoal: "#5B5551",
};

// ---------------------------------------------------------------------------
// Logo — a placeholder wordmark. Replace public/brand/amsah-logo.svg with the
// real AMSAH logo file (keep the same filename) and it appears everywhere.
// ---------------------------------------------------------------------------

const logo = (fg, sub) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 84" role="img" aria-label="AMSAH">
  <g fill="${fg}">
    <text x="160" y="46" text-anchor="middle"
      font-family="Cormorant Garamond, Georgia, serif" font-size="42"
      letter-spacing="10" font-weight="500">AMSAH</text>
    <text x="160" y="68" text-anchor="middle"
      font-family="Jost, Helvetica, Arial, sans-serif" font-size="9.5"
      letter-spacing="6.5" opacity="0.72">${sub}</text>
    <rect x="96" y="55" width="24" height="0.9" opacity="0.5"/>
    <rect x="200" y="55" width="24" height="0.9" opacity="0.5"/>
  </g>
</svg>`;

write("brand/amsah-logo.svg", logo(P.espresso, "CLOTHING STORE"));
write("brand/amsah-logo-light.svg", logo(P.ivory, "CLOTHING STORE"));
write("brand/amsah-mark.svg", `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="AMSAH">
  <rect width="64" height="64" fill="${P.espresso}"/>
  <text x="32" y="43" text-anchor="middle" fill="${P.ivory}"
    font-family="Cormorant Garamond, Georgia, serif" font-size="34" letter-spacing="1">A</text>
</svg>`);

// ---------------------------------------------------------------------------
// Textile motifs — abstract patterns standing in for fabric prints.
// ---------------------------------------------------------------------------

const motifs = {
  /** Fine diagonal weave. */
  weave: (id, ink) => `
    <pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="14" height="14" fill="none"/>
      <path d="M0 0v14" stroke="${ink}" stroke-width="1.1" opacity="0.5"/>
      <path d="M7 0v14" stroke="${ink}" stroke-width="0.5" opacity="0.28"/>
    </pattern>`,
  /** Small floral sprig, the classic lawn-print stand-in. */
  floral: (id, ink) => `
    <pattern id="${id}" width="64" height="64" patternUnits="userSpaceOnUse">
      <g stroke="${ink}" fill="none" stroke-width="1.1" opacity="0.42">
        <circle cx="16" cy="16" r="4.5"/><circle cx="16" cy="16" r="1.4" fill="${ink}" stroke="none"/>
        <path d="M16 21v9M12 26l4 3 4-3"/>
        <circle cx="48" cy="44" r="4.5"/><circle cx="48" cy="44" r="1.4" fill="${ink}" stroke="none"/>
        <path d="M48 49v9M44 54l4 3 4-3"/>
        <path d="M40 12q6 6 12 0M6 46q6 6 12 0"/>
      </g>
    </pattern>`,
  /** Geometric block print. */
  block: (id, ink) => `
    <pattern id="${id}" width="48" height="48" patternUnits="userSpaceOnUse">
      <g stroke="${ink}" fill="none" stroke-width="1.2" opacity="0.4">
        <rect x="8" y="8" width="14" height="14" transform="rotate(45 15 15)"/>
        <rect x="32" y="32" width="14" height="14" transform="rotate(45 39 39)"/>
        <circle cx="39" cy="9" r="2.4"/><circle cx="9" cy="39" r="2.4"/>
      </g>
    </pattern>`,
  /** Vertical chikankari-style dashes. */
  dash: (id, ink) => `
    <pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse">
      <g stroke="${ink}" stroke-width="1.4" stroke-linecap="round" opacity="0.38">
        <path d="M6 4v7M19 17v7M6 20v3M19 3v4"/>
      </g>
    </pattern>`,
  /** Plain — for solids and basics. */
  plain: () => "",
};

const motifNames = Object.keys(motifs);

/** Deterministic hash so the same slug always yields the same artwork. */
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

const swatches = [
  { bg: "#EDE4DA", ink: "#B39C86" },
  { bg: "#E3E7E2", ink: "#8FA08D" },
  { bg: "#EFE2E0", ink: "#C3A09A" },
  { bg: "#E6E4EC", ink: "#9A96AE" },
  { bg: "#F2EBDA", ink: "#BFA771" },
  { bg: "#DFE6EA", ink: "#8FA3AF" },
  { bg: "#EAE7E1", ink: "#A29A8E" },
  { bg: "#E9DFD6", ink: "#B79778" },
  { bg: "#DCE5DE", ink: "#87A08F" },
  { bg: "#F0E6E9", ink: "#C09AA5" },
];

/**
 * One placeholder garment shot: soft ground, textile motif, an abstract
 * garment silhouette, and an unmistakable "placeholder" caption.
 */
function productImage({ slug, label, index = 0, w = 900, h = 1200 }) {
  const seed = hash(`${slug}-${index}`);
  const sw = swatches[seed % swatches.length];
  const motifName = motifNames[(seed >> 3) % motifNames.length];
  const pid = `m-${slug.replace(/[^a-z0-9]/g, "")}-${index}`;
  const gid = `g-${pid}`;
  const motif = motifs[motifName](pid, sw.ink);

  // A simple, abstract garment shape — read as clothing without pretending to
  // be a photograph of a real AMSAH product.
  const cx = w / 2;
  const shoulder = h * 0.19;
  const hemY = h * 0.86;
  const halfShoulder = w * 0.19;
  const halfHem = w * 0.3;
  const silhouette = `
    M ${cx - halfShoulder} ${shoulder}
    C ${cx - halfShoulder - w * 0.11} ${shoulder + h * 0.05},
      ${cx - halfHem - w * 0.02} ${h * 0.5},
      ${cx - halfHem} ${hemY}
    Q ${cx} ${hemY + h * 0.035}, ${cx + halfHem} ${hemY}
    C ${cx + halfHem + w * 0.02} ${h * 0.5},
      ${cx + halfShoulder + w * 0.11} ${shoulder + h * 0.05},
      ${cx + halfShoulder} ${shoulder}
    Q ${cx} ${shoulder + h * 0.075}, ${cx - halfShoulder} ${shoulder} Z`;

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label} — placeholder image">
  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${P.white}"/>
      <stop offset="100%" stop-color="${P.ivoryDeep}"/>
    </linearGradient>
    ${motif}
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${gid})"/>
  <g>
    <path d="${silhouette}" fill="${sw.bg}"/>
    ${motif ? `<path d="${silhouette}" fill="url(#${pid})"/>` : ""}
    <path d="${silhouette}" fill="none" stroke="${sw.ink}" stroke-width="1.6" opacity="0.55"/>
    <path d="M ${cx - halfShoulder * 0.42} ${shoulder + h * 0.028}
             Q ${cx} ${shoulder + h * 0.085}, ${cx + halfShoulder * 0.42} ${shoulder + h * 0.028}"
          fill="none" stroke="${sw.ink}" stroke-width="1.6" opacity="0.55"/>
  </g>
  <g font-family="Jost, Helvetica, Arial, sans-serif" text-anchor="middle" fill="${P.charcoal}">
    <text x="${cx}" y="${h * 0.945}" font-size="19" letter-spacing="4.5" opacity="0.8">AMSAH</text>
    <text x="${cx}" y="${h * 0.972}" font-size="13" letter-spacing="2.6" opacity="0.55">PLACEHOLDER IMAGE</text>
  </g>
</svg>`;
}

/** Wide editorial banner / category tile. */
function bannerImage({ slug, title, kicker, w = 1920, h = 1080, tone = "light" }) {
  const seed = hash(slug);
  const sw = swatches[seed % swatches.length];
  const motifName = motifNames[(seed >> 5) % motifNames.length];
  const pid = `b-${slug.replace(/[^a-z0-9]/g, "")}`;
  const gid = `bg-${pid}`;
  const motif = motifs[motifName](pid, sw.ink) || motifs.weave(pid, sw.ink);
  const dark = tone === "dark";
  const text = dark ? P.ivory : P.espresso;

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title} — placeholder banner">
  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${dark ? P.espresso : sw.bg}"/>
      <stop offset="100%" stop-color="${dark ? "#241E1C" : P.ivory}"/>
    </linearGradient>
    ${motif}
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${gid})"/>
  <rect width="${w}" height="${h}" fill="url(#${pid})" opacity="${dark ? 0.25 : 0.5}"/>
  <g opacity="${dark ? 0.14 : 0.22}" fill="none" stroke="${dark ? P.ivory : sw.ink}" stroke-width="2">
    <circle cx="${w * 0.78}" cy="${h * 0.32}" r="${h * 0.3}"/>
    <circle cx="${w * 0.78}" cy="${h * 0.32}" r="${h * 0.2}"/>
    <circle cx="${w * 0.2}" cy="${h * 0.78}" r="${h * 0.16}"/>
  </g>
  <g text-anchor="middle" fill="${text}">
    <text x="${w / 2}" y="${h * 0.47}" font-family="Jost, Helvetica, Arial, sans-serif"
      font-size="${h * 0.026}" letter-spacing="${h * 0.011}" opacity="0.75">${kicker}</text>
    <text x="${w / 2}" y="${h * 0.58}" font-family="Cormorant Garamond, Georgia, serif"
      font-size="${h * 0.095}" letter-spacing="${h * 0.006}">${title}</text>
    <text x="${w / 2}" y="${h * 0.94}" font-family="Jost, Helvetica, Arial, sans-serif"
      font-size="${h * 0.018}" letter-spacing="${h * 0.005}" opacity="0.5">PLACEHOLDER IMAGE</text>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// Catalogue definition — kept in sync with prisma/seed.ts via this JSON file.
// ---------------------------------------------------------------------------

import { seedProducts } from "./catalog.mjs";

let imageCount = 0;
for (const product of seedProducts) {
  for (let i = 0; i < product.imageCount; i++) {
    write(
      `products/${product.slug}-${i + 1}.svg`,
      productImage({ slug: product.slug, label: product.name, index: i }),
    );
    imageCount++;
  }
}

const banners = [
  { slug: "hero-main", title: "The Autumn Edit", kicker: "NEW SEASON", w: 2000, h: 1100, tone: "light" },
  { slug: "hero-secondary", title: "Everyday Ease", kicker: "READY TO WEAR", w: 2000, h: 1100, tone: "dark" },
  { slug: "hero-tertiary", title: "Little Ones", kicker: "KIDS & BABY", w: 2000, h: 1100, tone: "light" },
  { slug: "collection-women", title: "Women", kicker: "SHOP THE EDIT", w: 1000, h: 1250 },
  { slug: "collection-girls", title: "Girls", kicker: "SHOP THE EDIT", w: 1000, h: 1250 },
  { slug: "collection-boys", title: "Boys", kicker: "SHOP THE EDIT", w: 1000, h: 1250 },
  { slug: "collection-kids", title: "Kids", kicker: "SHOP THE EDIT", w: 1000, h: 1250 },
  { slug: "promo-sale", title: "Season Sale", kicker: "UP TO 40% OFF", w: 1600, h: 900, tone: "dark" },
  { slug: "promo-unstitched", title: "Unstitched", kicker: "THREE PIECE SUITS", w: 1600, h: 900 },
  { slug: "editorial-craft", title: "Made With Care", kicker: "OUR CRAFT", w: 1600, h: 1100 },
  { slug: "editorial-fabric", title: "Fabric First", kicker: "THE DETAIL", w: 1200, h: 1500 },
  { slug: "about-story", title: "Our Story", kicker: "ABOUT AMSAH", w: 1600, h: 900 },
  { slug: "og-default", title: "AMSAH", kicker: "CLOTHING STORE", w: 1200, h: 630, tone: "dark" },
];

for (const b of banners) write(`banners/${b.slug}.svg`, bannerImage(b));

console.log(
  `Generated ${imageCount} product images, ${banners.length} banners and 3 logo files into public/.`,
);
