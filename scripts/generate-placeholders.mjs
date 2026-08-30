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

  // An abstract kurta silhouette: neckline, shoulders, sleeves and a flared
  // hem. Enough to read as clothing without imitating a real photograph.
  const cx = w / 2;
  const shoulderY = h * 0.2;
  const cuffY = h * 0.47;
  const underarmY = h * 0.43;
  const hemY = h * 0.88;

  const neckHalf = w * 0.06;
  const neckDepth = h * 0.045;
  const shoulderHalf = w * 0.2;
  const sleeveOuterHalf = w * 0.285;
  const sleeveInnerHalf = w * 0.215;
  const bodyHalf = w * 0.185;
  const hemHalf = w * 0.265;

  const silhouette = `
    M ${cx - neckHalf} ${shoulderY}
    L ${cx - shoulderHalf} ${shoulderY}
    L ${cx - sleeveOuterHalf} ${cuffY}
    L ${cx - sleeveInnerHalf} ${cuffY}
    L ${cx - bodyHalf} ${underarmY}
    L ${cx - hemHalf} ${hemY}
    Q ${cx} ${hemY + h * 0.03}, ${cx + hemHalf} ${hemY}
    L ${cx + bodyHalf} ${underarmY}
    L ${cx + sleeveInnerHalf} ${cuffY}
    L ${cx + sleeveOuterHalf} ${cuffY}
    L ${cx + shoulderHalf} ${shoulderY}
    L ${cx + neckHalf} ${shoulderY}
    Q ${cx} ${shoulderY + neckDepth}, ${cx - neckHalf} ${shoulderY}
    Z`;

  // A centre placket line, drawn separately so it sits on top of the motif.
  const placket = `M ${cx} ${shoulderY + neckDepth} L ${cx} ${h * 0.42}`;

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
  <g stroke-linejoin="round">
    <path d="${silhouette}" fill="${sw.bg}"/>
    ${motif ? `<path d="${silhouette}" fill="url(#${pid})"/>` : ""}
    <path d="${silhouette}" fill="none" stroke="${sw.ink}" stroke-width="2" opacity="0.6"/>
    <path d="${placket}" fill="none" stroke="${sw.ink}" stroke-width="1.4" opacity="0.35"/>
  </g>
  <g font-family="Jost, Helvetica, Arial, sans-serif" text-anchor="middle" fill="${P.charcoal}">
    <text x="${cx}" y="${h * 0.945}" font-size="19" letter-spacing="4.5" opacity="0.8">AMSAH</text>
    <text x="${cx}" y="${h * 0.972}" font-size="13" letter-spacing="2.6" opacity="0.55">PLACEHOLDER IMAGE</text>
  </g>
</svg>`;
}

/**
 * Wide editorial banner / category tile.
 *
 * Deliberately text-free apart from a small caption: these sit underneath
 * overlaid headings and buttons, exactly where real photography will go, so
 * baked-in titles would collide with the page copy.
 */
function bannerImage({ slug, w = 1920, h = 1080, tone = "light" }) {
  const seed = hash(slug);
  const sw = swatches[seed % swatches.length];
  const motifName = motifNames[(seed >> 5) % motifNames.length];
  const pid = `b-${slug.replace(/[^a-z0-9]/g, "")}`;
  const gid = `bg-${pid}`;
  const motif = motifs[motifName](pid, sw.ink) || motifs.weave(pid, sw.ink);
  const dark = tone === "dark";
  const caption = dark ? P.ivory : P.charcoal;

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Placeholder banner">
  <defs>
    <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${dark ? "#4A403C" : sw.bg}"/>
      <stop offset="100%" stop-color="${dark ? "#241E1C" : P.ivoryDeep}"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${gid})"/>
  ${motif ? `<defs>${motif}</defs><rect width="${w}" height="${h}" fill="url(#${pid})" opacity="${dark ? 0.2 : 0.45}"/>` : ""}
  <g opacity="${dark ? 0.13 : 0.2}" fill="none" stroke="${dark ? P.ivory : sw.ink}" stroke-width="2">
    <circle cx="${w * 0.76}" cy="${h * 0.3}" r="${h * 0.3}"/>
    <circle cx="${w * 0.76}" cy="${h * 0.3}" r="${h * 0.19}"/>
    <circle cx="${w * 0.18}" cy="${h * 0.8}" r="${h * 0.15}"/>
  </g>
  <text x="${w / 2}" y="${h * 0.955}" text-anchor="middle" fill="${caption}"
    font-family="Jost, Helvetica, Arial, sans-serif"
    font-size="${Math.max(11, h * 0.016)}" letter-spacing="${Math.max(3, h * 0.005)}" opacity="0.45">PLACEHOLDER IMAGE</text>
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
];

for (const b of banners) write(`banners/${b.slug}.svg`, bannerImage(b));

// The social sharing card is the one banner that should carry the wordmark —
// it is never used as a background behind page copy.
write(
  "banners/og-default.svg",
  `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630" role="img" aria-label="AMSAH Clothing Store">
  <rect width="1200" height="630" fill="${P.espresso}"/>
  ${motifs.floral("og-motif", P.ivory)}
  <rect width="1200" height="630" fill="url(#og-motif)" opacity="0.16"/>
  <g text-anchor="middle" fill="${P.ivory}">
    <text x="600" y="315" font-family="Cormorant Garamond, Georgia, serif" font-size="86" letter-spacing="22">AMSAH</text>
    <text x="600" y="362" font-family="Jost, Helvetica, Arial, sans-serif" font-size="17" letter-spacing="11" opacity="0.7">CLOTHING STORE</text>
    <text x="600" y="430" font-family="Jost, Helvetica, Arial, sans-serif" font-size="16" letter-spacing="3" opacity="0.55">WOMEN · GIRLS · BOYS · KIDS</text>
  </g>
</svg>`,
);

console.log(
  `Generated ${imageCount} product images, ${banners.length} banners and 3 logo files into public/.`,
);
