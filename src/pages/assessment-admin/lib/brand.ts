// A company's brand for the co-branded, lightly white-labeled taker page
// (Chandler, Nov 5: "put in the website of the company … go scrape and try
// to pull the logo and the theme, like their primary color system or their
// background color, so that we can layer a theme that's subtle but make it
// feel kind of white labeled … rather than ask them for color hex, maybe we
// just try to get the website and go pull it"). This module is the pure part:
// reading a page's HTML and CSS for logo candidates and colors, the color
// math, and the CSS variables the taker page sets from a confirmed brand.
// The fetching is the API route (src/pages/ai-inventory/api/brand.ts); the
// admin confirms what was found (or uploads a logo) on the setup wizard.
// Client-safe: no D1, no fetch.

export interface CompanyBrand {
  /** The accent, optional (Nov 9; Chandler: buttons stay black, the brand "sparingly"): the progress bar and the lit states. A hex color, or null for none. */
  primary: string | null;
  /** The page's ground, when the site's is light; the taker page tints its paper toward it. A hex color, or null to keep Leland's. */
  background: string | null;
  /** The website it came from, or null when set by hand. */
  website: string | null;
  /** Where the logo on the row came from. */
  logoFrom: "site" | "upload" | null;
  /** The admin confirmed the theme on the wizard; until then the taker page stays Leland's. */
  confirmed: boolean;
  fetchedAt: string | null;
}

export type LogoSource =
  | "apple-touch-icon"
  | "icon"
  | "og:image"
  | "logo-img"
  | "inline-svg"
  | "clearbit";

/** A logo's shape class for the lock-up (Nov 12): see `logoShape`. */
export type LogoShape = "square" | "mid" | "wide";

/** What a page gave up: the candidates the admin picks from. */
export interface BrandCandidates {
  title: string | null;
  /** Wordmarks first (Nov 12, `rankLogos`); `aspect` is width over height when the image says, else null. */
  logos: { src: string; from: LogoSource; aspect: number | null }[];
  colors: {
    primary: string | null;
    background: string | null;
    themeColor: string | null;
    /** The site's most-used saturated colors, strongest first, for the swatches. */
    palette: string[];
  };
}

// --- color math -------------------------------------------------------------

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** A CSS color as rgb, or null: #rgb, #rrggbb, #rrggbbaa (alpha ignored unless fully transparent), rgb()/rgba(). */
export function parseColor(v: string): Rgb | null {
  const t = v.trim().toLowerCase();
  let m = t.match(/^#([0-9a-f]{3,4})$/);
  if (m) {
    const h = m[1]!;
    if (h.length === 4 && h[3] === "0") return null;
    return {
      r: parseInt(h[0]! + h[0]!, 16),
      g: parseInt(h[1]! + h[1]!, 16),
      b: parseInt(h[2]! + h[2]!, 16),
    };
  }
  m = t.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/);
  if (m) {
    if (m[2] === "00") return null;
    const h = m[1]!;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }
  m = t.match(
    /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/,
  );
  if (m) {
    const a =
      m[4] === undefined
        ? 1
        : m[4].endsWith("%")
          ? Number(m[4].slice(0, -1)) / 100
          : Number(m[4]);
    if (a < 0.5) return null;
    const c = (x: string) => Math.min(255, Number(x));
    return { r: c(m[1]!), g: c(m[2]!), b: c(m[3]!) };
  }
  return null;
}

export const toHex = (c: Rgb): string =>
  `#${[c.r, c.g, c.b]
    .map((x) =>
      Math.round(Math.min(255, Math.max(0, x)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

export function toHsl(c: Rgb): { h: number; s: number; l: number } {
  const r = c.r / 255,
    g = c.g / 255,
    b = c.b / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h =
    max === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  h /= 6;
  return { h, s, l };
}

export function fromHsl(h: number, s: number, l: number): Rgb {
  if (s === 0) return { r: l * 255, g: l * 255, b: l * 255 };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return { r: f(h + 1 / 3) * 255, g: f(h) * 255, b: f(h - 1 / 3) * 255 };
}

/** WCAG relative luminance. */
export function luminance(c: Rgb): number {
  const ch = (v: number) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}
export const contrast = (a: Rgb, b: Rgb): number => {
  const la = luminance(a),
    lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const INK: Rgb = { r: 26, g: 26, b: 26 };

/** The text color on the accent: white when it reads, else ink. */
export const inkOn = (primary: Rgb): "#ffffff" | "#1a1a1a" =>
  contrast(primary, WHITE) >= 3 ? "#ffffff" : "#1a1a1a";

/** An accent that works as a button: too light or too washed out gets pulled down until white type reads on it. */
export function usableAccent(c: Rgb): Rgb {
  let { h, s, l } = toHsl(c);
  let out = c;
  for (let i = 0; i < 12 && contrast(out, WHITE) < 3; i++) {
    l = Math.max(0.12, l - 0.05);
    out = fromHsl(h, s, l);
  }
  return out;
}

/** Two colors mixed, `t` of the second (0 keeps the first). */
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
});

// --- reading a page -------------------------------------------------------------

/** What the HTML alone says: the title, the icon and image candidates, the stylesheets to fetch, the inline CSS, the theme color. */
export function readHtml(
  html: string,
  baseUrl: string,
): {
  title: string | null;
  icons: { url: string; from: LogoSource; size: number }[];
  /** Inline `<svg>` wordmarks from the header (Nov 12), as standalone markup. */ svgs: string[];
  stylesheets: string[];
  inlineCss: string;
  themeColor: string | null;
} {
  const abs = (u: string): string | null => {
    try {
      return new URL(u.trim().replace(/&amp;/g, "&"), baseUrl).toString();
    } catch {
      return null;
    }
  };
  const attrs = (tag: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const m of tag.matchAll(
      /([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
    ))
      out[m[1]!.toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? "").trim();
    return out;
  };
  const title =
    html
      .match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1]
      ?.replace(/\s+/g, " ")
      .trim() ?? null;
  const icons: { url: string; from: LogoSource; size: number }[] = [];
  const stylesheets: string[] = [];
  let themeColor: string | null = null;
  for (const m of html.matchAll(/<(link|meta|img)\b[^>]*>/gi)) {
    const tag = m[0];
    const a = attrs(tag);
    const kind = m[1]!.toLowerCase();
    if (kind === "link") {
      const rel = (a.rel ?? "").toLowerCase();
      const href = a.href ? abs(a.href) : null;
      if (!href) continue;
      if (/stylesheet/.test(rel)) stylesheets.push(href);
      else if (/apple-touch-icon/.test(rel))
        icons.push({
          url: href,
          from: "apple-touch-icon",
          size: Number((a.sizes ?? "180").split("x")[0]) || 180,
        });
      else if (/\bicon\b/.test(rel))
        icons.push({
          url: href,
          from: "icon",
          size:
            Number((a.sizes ?? "32").split("x")[0]) ||
            (href.endsWith(".svg") ? 512 : 32),
        });
    } else if (kind === "meta") {
      const name = (a.name ?? a.property ?? "").toLowerCase();
      if (name === "theme-color" && a.content && parseColor(a.content))
        themeColor = toHex(parseColor(a.content)!);
      if (name === "og:image" && a.content) {
        const u = abs(a.content);
        if (u) icons.push({ url: u, from: "og:image", size: 600 });
      }
    } else if (kind === "img") {
      // An <img> whose src, alt or class says "logo", near the top of the page: the most likely wordmark.
      const hint =
        `${a.src?.startsWith("data:") ? "" : (a.src ?? "")} ${a.alt ?? ""} ${a.class ?? ""} ${a.id ?? ""}`.toLowerCase();
      // An SVG inlined as a data URL counts too (Nov 12): the route takes it as it is, nothing to fetch.
      const src = a.src
        ? a.src.startsWith("data:")
          ? /^data:image\/svg\+xml[;,]/i.test(a.src) && a.src.length < 80_000
            ? a.src.replace(/&amp;/g, "&")
            : null
          : abs(a.src)
        : null;
      if (src && /logo|wordmark|brand/.test(hint) && m.index! < 40000)
        icons.push({ url: src, from: "logo-img", size: 400 });
    }
  }
  const inlineCss = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((x) => x[1]!)
    .join("\n");
  const svgs = inlineSvgLogos(html);
  // Bigger first within a kind; a wordmark image first of all, then the touch icon, then icons, then the og image (often a photo).
  const rank: Record<LogoSource, number> = {
    "inline-svg": 0,
    "logo-img": 0,
    "apple-touch-icon": 1,
    icon: 2,
    "og:image": 3,
    clearbit: 4,
  };
  const seen = new Set<string>();
  const ordered = icons
    .sort((x, y) => rank[x.from] - rank[y.from] || y.size - x.size)
    .filter((x) => (seen.has(x.url) ? false : (seen.add(x.url), true)));
  return {
    title,
    icons: ordered,
    svgs,
    stylesheets: stylesheets.slice(0, 4),
    inlineCss,
    themeColor,
  };
}

/**
 * The header's inline `<svg>` wordmarks (Nov 12; most sites draw their logo
 * inline, so the icon links were all the reader found and a square favicon
 * won): an `<svg>` near the top of the page that calls itself a logo, or
 * that sits first inside a home link (`<a href="/">`, or one named logo or
 * brand), with a viewBox or a width and height, nothing pulled from a sprite
 * (`<use>`), and wider than tall. Returned as standalone markup with the
 * namespace on, three at most.
 */
export function inlineSvgLogos(html: string): string[] {
  const out: string[] = [];
  // From the body, not the top of the file: a Shopify home page carries 350 KB of scripts and styles in its <head> before the
  // header ever appears (lolablankets.com, Nov 12). The first 400 KB of the body is enough for any header.
  const bodyAt = html.search(/<body\b/i);
  const head = html.slice(
    bodyAt < 0 ? 0 : bodyAt,
    (bodyAt < 0 ? 0 : bodyAt) + 400_000,
  );
  for (const m of head.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi)) {
    const svg = m[0];
    if (
      svg.length < 120 ||
      svg.length > 60_000 ||
      /<use\b/i.test(svg) ||
      /<(?:image|foreignObject)\b/i.test(svg)
    )
      continue;
    const tag = svg.match(/^<svg\b[^>]*>/i)![0];
    const before = head.slice(Math.max(0, m.index! - 400), m.index!);
    const wrapper = [...before.matchAll(/<(?:div|span|a|h1|p)\b[^>]*>/gi)]
      .slice(-2)
      .map((x) => x[0])
      .join(" "); // the element(s) holding it, e.g. class="header__logo"
    const named =
      /logo|wordmark|brand/i.test(tag) ||
      /logo|wordmark/i.test(wrapper) ||
      /<title[^>]*>[^<]*(?:logo|home)\b/i.test(svg);
    const link = [...before.matchAll(/<a\b[^>]*>/gi)].pop()?.[0] ?? "";
    const between = before.slice(before.lastIndexOf(link) + link.length);
    const home =
      !!link &&
      !/<svg\b|<img\b|<\/a>/i.test(between) &&
      (/logo|brand|home/i.test(link) || /href\s*=\s*["']\/?["']/.test(link));
    if (!named && !home) continue;
    const aspect = svgAspect(tag);
    if (!aspect || aspect < 1.2) continue;
    const normalized = /\sxmlns\s*=/.test(tag)
      ? svg
      : svg.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    const drawn = (s: string) =>
      s
        .replace(/^<svg\b[^>]*>/i, "")
        .replace(/<title[^>]*>[^<]*<\/title>/gi, "")
        .replace(/\s(?:fill|stroke|class|id)\s*=\s*"[^"]*"/gi, "")
        .replace(/\s+/g, ""); // the geometry alone: ids and fills differ between copies (currentColor in the header, a hex in the drawer)
    const paths = drawn(normalized);
    if (out.some((x) => drawn(x) === paths)) continue; // the same mark drawn twice (desktop header and the drawer)
    out.push(normalized);
    if (out.length === 3) break;
  }
  return out;
}

// --- the logo's shape (Nov 12) -----------------------------------------------
// Chandler: "the way we display the company's logo is kinda janky sometimes
// and smaller than it should be … smaller square icons looking too much like
// favicons next to our leland wordmark (which is more horizontal)". A fixed
// height suits a wordmark and starves a square mark (a 1:1 mark at the
// wordmark's height has a fifth of its area), so the lock-up sizes by shape:
// the image's aspect is read from its bytes on the server and the shape class
// picks the size; a logo whose bytes don't say is measured in the browser.

/** The shape class for an aspect (width over height): under 1.6 a square-ish mark, under 2.6 a short wordmark, else a wide one. Null when unknown. */
export function logoShape(aspect: number | null | undefined): LogoShape | null {
  if (!aspect || !Number.isFinite(aspect) || aspect <= 0) return null;
  return aspect < 1.6 ? "square" : aspect < 2.6 ? "mid" : "wide";
}

/** The width over height an `<svg>` opening tag declares (viewBox first, then width and height in plain units), or null. */
function svgAspect(tag: string): number | null {
  const attr = (n: string) =>
    tag
      .match(new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))
      ?.slice(1)
      .find((x) => x !== undefined)
      ?.trim() ?? null;
  const vb = attr("viewBox");
  if (vb) {
    const p = vb.split(/[\s,]+/).map(Number);
    if (p.length === 4 && p[2]! > 0 && p[3]! > 0) return p[2]! / p[3]!;
  }
  const num = (v: string | null) =>
    v && /^\d+(\.\d+)?(px)?$/.test(v) ? parseFloat(v) : null;
  const w = num(attr("width")),
    h = num(attr("height"));
  return w && h ? w / h : null;
}

/** The bytes of a data URL's payload, the first `max` of them; null for anything but a data URL. */
function dataBytes(
  src: string,
  max: number,
): { type: string; bytes: Uint8Array } | null {
  const m = src.match(/^data:([^;,]+)((?:;[^;,]*)*),/i);
  if (!m) return null;
  const type = m[1]!.toLowerCase();
  const payload = src.slice(m[0].length);
  if (/;base64/i.test(m[2]!)) {
    const chunk = payload
      .slice(0, Math.ceil(max / 3) * 4)
      .replace(/[^A-Za-z0-9+/=]/g, "");
    try {
      const bin = atob(chunk.slice(0, chunk.length - (chunk.length % 4)));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return { type, bytes };
    } catch {
      return null;
    }
  }
  try {
    return {
      type,
      bytes: new TextEncoder().encode(
        decodeURIComponent(payload.slice(0, max * 3)).slice(0, max),
      ),
    };
  } catch {
    return { type, bytes: new TextEncoder().encode(payload.slice(0, max)) };
  }
}

/**
 * A logo's width over height read from a data URL's bytes without decoding
 * the image: SVG (viewBox, or width and height), PNG, GIF, WebP and JPEG
 * headers. Null for a path, an unknown type or bytes that don't say.
 */
export function imageAspect(src: string | null | undefined): number | null {
  if (!src) return null;
  const d = dataBytes(src, 65_536);
  if (!d) return null;
  const b = d.bytes;
  const u16be = (i: number) => (b[i]! << 8) | b[i + 1]!;
  const u16le = (i: number) => b[i]! | (b[i + 1]! << 8);
  const u32be = (i: number) =>
    ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
  const ratio = (w: number, h: number) => (w > 0 && h > 0 ? w / h : null);
  if (d.type === "image/svg+xml" || b[0] === 0x3c) {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(b);
    const tag = text.match(/<svg\b[^>]*>/i)?.[0];
    return tag ? svgAspect(tag) : null;
  }
  if (b[0] === 0x89 && b[1] === 0x50 && b.length >= 24)
    return ratio(u32be(16), u32be(20)); // PNG IHDR
  if (b[0] === 0x47 && b[1] === 0x49 && b.length >= 10)
    return ratio(u16le(6), u16le(8)); // GIF
  if (
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b.length >= 30
  ) {
    // WebP: VP8X carries 24-bit sizes minus one; VP8L packs 14 bits each; VP8 has 14-bit sizes at the frame header.
    const fmt = String.fromCharCode(b[12]!, b[13]!, b[14]!, b[15]!);
    if (fmt === "VP8X")
      return ratio(
        1 + (b[24]! | (b[25]! << 8) | (b[26]! << 16)),
        1 + (b[27]! | (b[28]! << 8) | (b[29]! << 16)),
      );
    if (fmt === "VP8L")
      return ratio(
        1 + (b[21]! | ((b[22]! & 0x3f) << 8)),
        1 + ((b[22]! >> 6) | (b[23]! << 2) | ((b[24]! & 0x0f) << 10)),
      );
    if (fmt === "VP8 ") return ratio(u16le(26) & 0x3fff, u16le(28) & 0x3fff);
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    // JPEG: walk the segments to a start-of-frame.
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = b[i + 1]!;
      if (
        marker === 0xd8 ||
        marker === 0x01 ||
        (marker >= 0xd0 && marker <= 0xd7)
      ) {
        i += 2;
        continue;
      }
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2)
        return ratio(u16be(i + 7), u16be(i + 5));
      i += 2 + u16be(i + 2);
    }
    return null;
  }
  return null;
}

/**
 * The logo candidates in the order the wizard offers them (Nov 12): the
 * page's own wordmarks (an inline svg, a logo image or an icon that is
 * wider than tall) first, its square marks next, and the share image and
 * the clearbit mark last, since a share image is usually a photo. Stable
 * within each group, so the reader's own order (a logo image before a
 * touch icon before an icon, bigger first) still decides ties.
 */
export function rankLogos<
  T extends { from: LogoSource; aspect: number | null },
>(logos: T[]): T[] {
  const group = (l: T) =>
    l.from === "og:image" || l.from === "clearbit"
      ? 2
      : logoShape(l.aspect) === "square"
        ? 1
        : 0;
  return logos
    .map((l, i) => ({ l, i }))
    .sort((a, b) => group(a.l) - group(b.l) || a.i - b.i)
    .map((x) => x.l);
}

/** The colors a stylesheet uses, counted, with a boost for ones named as the brand (`--primary`, `--brand`, `--accent`) or sitting on buttons. */
export function countColors(css: string): Map<string, number> {
  const counts = new Map<string, number>();
  const add = (raw: string, w: number) => {
    const c = parseColor(raw);
    if (!c) return;
    const hex = toHex(c);
    counts.set(hex, (counts.get(hex) ?? 0) + w);
  };
  // Named custom properties carry intent: a brand color declared once outweighs a gray used a hundred times.
  for (const m of css.matchAll(
    /--([a-z0-9-]*(?:primary|brand|accent|main)[a-z0-9-]*)\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))/gi,
  ))
    add(m[2]!, 40);
  for (const m of css.matchAll(
    /(?:^|[;{\s])(?:button|\.btn[a-z0-9_-]*|\.button[a-z0-9_-]*|\.cta[a-z0-9_-]*)[^{]*\{[^}]*background(?:-color)?\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))/gi,
  ))
    add(m[1]!, 25);
  for (const m of css.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi))
    add(m[0], 1);
  return counts;
}

/** The brand colors from the counts: the most-used saturated mid-tone as the accent, the most-used very light color as the ground. */
export function pickColors(
  counts: Map<string, number>,
  themeColor: string | null,
): BrandCandidates["colors"] {
  const scored = [...counts.entries()].map(([hex, n]) => {
    const c = parseColor(hex)!;
    const { s, l } = toHsl(c);
    return { hex, n, c, s, l };
  });
  const accents = scored
    .filter((x) => x.s >= 0.3 && x.l >= 0.18 && x.l <= 0.72)
    .sort((a, b) => b.n * (0.6 + a.s) - a.n * (0.6 + b.s) || b.n - a.n);
  const grounds = scored
    .filter((x) => x.l >= 0.9 && x.s <= 0.4 && x.hex !== "#ffffff")
    .sort((a, b) => b.n - a.n);
  const theme = themeColor ? parseColor(themeColor) : null;
  let primary = accents[0]?.hex ?? null;
  // The theme color wins when it is a usable accent and the stylesheets agree it is in use at all.
  if (theme) {
    const t = toHsl(theme);
    if (t.s >= 0.3 && t.l >= 0.18 && t.l <= 0.72) primary = toHex(theme);
  }
  const background =
    grounds[0]?.hex ?? (theme && toHsl(theme).l >= 0.9 ? toHex(theme) : null);
  const palette = accents.slice(0, 6).map((x) => x.hex);
  if (primary && !palette.includes(primary)) palette.unshift(primary);
  return {
    primary: primary ? toHex(usableAccent(parseColor(primary)!)) : null,
    background,
    themeColor,
    palette: palette.slice(0, 6),
  };
}

// --- the taker page's variables ------------------------------------------------

/** Leland's paper, the ground the brand's background tints toward. */
export const LELAND_PAPER = "#f5f3ef";

/**
 * The CSS custom properties a confirmed brand sets on the page: the accent
 * (when the admin gave one) for the progress bar and the lit states, a soft
 * wash of it, and the paper mixed a third of the way toward the site's
 * ground when that ground is light. Subtle on purpose (Chandler: "subtle but
 * make it feel kind of white labeled"; Nov 9: buttons stay black, the brand
 * "sparingly"): the buttons, the orb, the ink and the type stay Leland's.
 * Empty for no brand or one not yet confirmed.
 */
export function brandVars(b: CompanyBrand | null | undefined): string {
  if (!b || !b.confirmed) return "";
  const p = b.primary ? parseColor(b.primary) : null;
  const vars: string[] = [];
  if (p) {
    const accent = usableAccent(p);
    vars.push(
      `--brand:${toHex(accent)}`,
      `--brand-ink:${inkOn(accent)}`,
      `--brand-soft:${toHex(mix(WHITE, accent, 0.12))}`,
      `--brand-mid:${toHex(mix(WHITE, accent, 0.45))}`,
    );
  }
  const g = b.background ? parseColor(b.background) : null;
  if (g && toHsl(g).l >= 0.9)
    vars.push(`--paper:${toHex(mix(parseColor(LELAND_PAPER)!, g, 0.35))}`);
  return vars.join(";");
}

/** A brand record kept honest: hex colors only (the accent optional since Nov 9), the flags as booleans. Null when the record is not an object. */
export function normalizeBrand(v: unknown): CompanyBrand | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const p = typeof o.primary === "string" ? parseColor(o.primary) : null;
  const bg = typeof o.background === "string" ? parseColor(o.background) : null;
  return {
    primary: p ? toHex(p) : null,
    background: bg ? toHex(bg) : null,
    website: typeof o.website === "string" && o.website ? o.website : null,
    logoFrom:
      o.logoFrom === "site" || o.logoFrom === "upload" ? o.logoFrom : null,
    confirmed: o.confirmed === true,
    fetchedAt: typeof o.fetchedAt === "string" ? o.fetchedAt : null,
  };
}

/** A website as typed ("weave.com", "https://www.weave.com/about") as the origin to read, or null. */
export function websiteUrl(
  v: string,
  o: { allowLocal?: boolean } = {},
): string | null {
  const t = v.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    const local = /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(
      u.hostname,
    );
    if (local ? !o.allowLocal : !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname))
      return null;
    return `${u.protocol}//${u.hostname}${u.port ? `:${u.port}` : ""}/`;
  } catch {
    return null;
  }
}
