// Downloads official logos for the mobile dataset into public/logos/<id>.<ext> and writes
// src/data/mobile-logos.json { id: { file, source } }. Desktop logos live in src/data/logos.json;
// this file is for brands that only appear on mobile.browserwall.org.
// Usage: node scripts/fetch-mobile-logos.mjs [--force] [id ...]
// Sources: the project's own site icon (SVG or touch icon), then Wikimedia Commons "<name> logo".
// Logos are only kept when they are vector or at least 96px, never an .ico, and never an SVG with scripts.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const MOBILE = JSON.parse(readFileSync("src/data/mobile-browsers.json", "utf8"));
const DESKTOP_LOGOS = JSON.parse(readFileSync("src/data/logos.json", "utf8"));
const MOBILE_LOGOS = "src/data/mobile-logos.json";
const logos = existsSync(MOBILE_LOGOS) ? JSON.parse(readFileSync(MOBILE_LOGOS, "utf8")) : {};
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));
const UA = { "User-Agent": "browserwall-logo-fetcher/1.0 (personal project)" };
mkdirSync("public/logos", { recursive: true });

// Known-good official assets, checked by hand: the site-favicon heuristic picks up the OS or the
// host's icon for these projects (GitHub's favicon, a Wikimedia photo of a Scottish Mull, …).
const OVERRIDES = {
  mull: ["https://raw.githubusercontent.com/Divested-Mobile/Mull-Fenix/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"],
  iceraven: ["https://raw.githubusercontent.com/fork-maintainers/iceraven-browser/iceraven/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"],
  kiwi: ["https://raw.githubusercontent.com/kiwibrowser/src.next/master/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png"],
  "samsung-browser": ["https://upload.wikimedia.org/wikipedia/commons/5/59/Samsung_Internet_logo_2025.svg"],
  "uc-browser": [],
  "onion-browser": ["https://onionbrowser.com/assets/img/logo-svg.svg"],
  vanadium: ["https://grapheneos.org/static/app-icons/vanadium.png"],
  angelfish: ["https://dl.flathub.org/media/org/kde/angelfish/baf780e547ef3559e554509cea6e2a90/icons/128x128@2/org.kde.angelfish.png"],
  "morph-browser": ["https://gitlab.com/ubports/development/core/morph-browser/-/raw/main/morph-browser.svg"],
  lemur: ["https://www.lemurbrowser.com/favicon.svg"],
  "icab-mobile": ["http://www.icab.de/download.html"],
  quetta: ["https://www.quetta.net/favicon.ico"],
  weblibre: ["https://f-droid.org/repo/eu.weblibre.gecko/en-US/icon.png"],
  "foss-browser": ["https://f-droid.org/repo/de.baumann.browser/en-US/icon.png"],
  fulguris: ["https://f-droid.org/repo/net.slions.fulguris.full.fdroid/en-US/icon.png"],
  "norton-neo-mobile": [],
  "cra-ios": [],
  "thorium-android": [],
  "mi-browser": ["https://upload.wikimedia.org/wikipedia/commons/2/29/Xiaomi_logo.svg"],
  bromite: ["https://www.bromite.org/logo.svg"],
  hinagi: ["https://raw.githubusercontent.com/hakanviolet/Hinagi/HEAD/docs/site/icon.svg"],
  vedalia: ["https://raw.githubusercontent.com/kleops9/ladybird-android/android/UI/Android/fastlane/metadata/android/en-US/images/icon.png"],
  limes: ["https://tenlux.tech/limes/favicon-256.png"],
};

const EXT = { "image/svg+xml": "svg", "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg", "image/gif": "gif", "image/avif": "avif" };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Current logo file for an entry: an explicit desktop id, or a file fetched earlier for this id. */
const currentFile = (b) => (b.logo ? DESKTOP_LOGOS[b.logo]?.file : null) ?? logos[b.id]?.file ?? null;

async function get(url, ms = 20000) {
  try { return await fetch(url, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(ms) }); }
  catch { return new Response(null, { status: 599 }); }
}

function pngSize(buf) {
  if (buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

async function download(url) {
  const r = await get(url);
  if (!r.ok) return null;
  let type = (r.headers.get("content-type") ?? "").split(";")[0].trim();
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 400) return null;
  const head = buf.subarray(0, 300).toString("utf8").trim();
  if (!EXT[type]) {
    if (/^<\?xml|^<svg/i.test(head) && /<svg/i.test(buf.toString("utf8", 0, 3000))) type = "image/svg+xml";
    else if (pngSize(buf)) type = "image/png";
    else return null; // icons (.ico) are rejected: too small for cards
  }
  if (type === "image/svg+xml" && /<script|<foreignObject/i.test(buf.toString("utf8"))) return null;
  if (type === "image/png") {
    const size = pngSize(buf);
    if (!size || size.w < 96 || size.h < 96) return null;
  }
  return { buf, ext: EXT[type], type };
}

/** Icons declared by the project's own site: SVG first, then the largest touch/manifest icon. */
async function siteCandidates(website) {
  if (!website) return [];
  const r = await get(website);
  if (!r.ok) return [];
  const base = r.url;
  const html = (await r.text()).slice(0, 400000);
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag, a) => tag.match(new RegExp(`\\b${a}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
  const scored = [];
  for (const l of links) {
    const rel = (attr(l, "rel") ?? "").toLowerCase();
    const href = attr(l, "href");
    if (!href || !/icon/.test(rel) || /mask-icon/.test(rel)) continue;
    const url = new URL(href.replace(/&amp;/g, "&"), base).href;
    const size = parseInt((attr(l, "sizes") ?? "").split("x")[0]) || 0;
    let score = size;
    if (/\.svg(\?|$)/i.test(url) || /svg/.test(attr(l, "type") ?? "")) score = 1000;
    else if (/apple-touch/.test(rel)) score = Math.max(size, 180);
    scored.push({ url, score });
  }
  const manifest = links.find((l) => /rel=["']manifest/i.test(l));
  if (manifest) {
    try {
      const murl = new URL(attr(manifest, "href"), base).href;
      const m = await (await get(murl)).json();
      for (const ic of m.icons ?? []) {
        const size = parseInt((ic.sizes ?? "").split("x")[0]) || 0;
        scored.push({ url: new URL(ic.src, murl).href, score: /svg/.test(ic.type ?? ic.src) ? 1000 : size });
      }
    } catch {}
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.url);
}

/** The app icon from the browser's Google Play listing (og:image on play-lh). */
async function playIconCandidates(stores) {
  const url = stores?.play;
  if (!url) return [];
  const r = await get(url);
  if (!r.ok) return [];
  const html = await r.text();
  const img = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  return img && /play-lh\.googleusercontent\.com/.test(img) ? [img] : [];
}

/** The launcher icon the project ships in its own repository (GitHub or GitLab tree). */
async function repoIconCandidates(repo) {
  if (!repo) return [];
  const gh = repo.match(/github\.com\/([^/]+)\/([^/?#]+)/);
  if (gh) {
    const api = `https://api.github.com/repos/${gh[1]}/${gh[2]}/git/trees/HEAD?recursive=1`;
    const json = await (await get(api)).json().catch(() => null);
    const hits = (json?.tree ?? [])
      .filter((t) => /(^|\/)(ic_launcher|app_icon|logo)[^/]*\.(png|svg|webp)$/i.test(t.path) && (t.size ?? 0) > 2000)
      .sort((a, b) => (b.path.includes("xxxhdpi") ? 1 : 0) - (a.path.includes("xxxhdpi") ? 1 : 0) || (b.size ?? 0) - (a.size ?? 0));
    return hits.slice(0, 3).map((t) => `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/HEAD/${t.path}`);
  }
  return [];
}

/** Wikimedia Commons search for "<name> logo"; the file name must mention the browser. */
async function commonsCandidates(name) {
  const key = norm(name.replace(/\b(browser|private|secure)\b/gi, "")) || norm(name);
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(`${name} logo`)}&prop=imageinfo&iiprop=url&iiurlwidth=256`;
  const json = await (await get(api)).json().catch(() => null);
  const pages = Object.values(json?.query?.pages ?? {});
  return pages
    .filter((p) => norm(p.title).includes(key) && /logo|icon/.test(norm(p.title)))
    .map((p) => p.imageinfo?.[0]?.thumburl ?? p.imageinfo?.[0]?.url)
    .filter(Boolean);
}

let changed = 0;
for (const b of MOBILE) {
  if (only.length && !only.includes(b.id)) continue;
  if (currentFile(b) && !force) continue;

  const candidates = [
    ...(OVERRIDES[b.id] ?? []),
    ...(await playIconCandidates(b.stores)),
    ...(await repoIconCandidates(b.repo)),
    ...(await siteCandidates(b.website)),
    ...(await commonsCandidates(b.name)),
  ];
  let saved = null;
  for (const url of candidates) {
    const dl = await download(url);
    if (!dl) continue;
    saved = { url, ...dl };
    break;
  }
  if (!saved) {
    console.log(`SKIP ${b.id} (${b.name}): no usable icon`);
    continue;
  }
  const file = `/logos/${b.id}.${saved.ext}`;
  writeFileSync(`public${file}`, saved.buf);
  logos[b.id] = { file, source: saved.url, kind: "website" };
  changed++;
  console.log(`OK   ${b.id}: ${file} (${saved.type}, from ${saved.url})`);
}

const sorted = Object.fromEntries(Object.entries(logos).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(MOBILE_LOGOS, JSON.stringify(sorted, null, 2) + "\n");
console.log(`\n${changed} logos written, ${Object.keys(sorted).length} in ${MOBILE_LOGOS}`);
