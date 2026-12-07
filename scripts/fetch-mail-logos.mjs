// Downloads logos for the local email-clients beta into public/mail-logos/<id>.<ext> and writes
// src/data/mail-logos.json { id: { file, source } }.
// Usage: node scripts/fetch-mail-logos.mjs [--force] [id ...]
// Order: hand-checked overrides, App Store artwork, Play og:image, the project's own site icon, the
// repository's icon, then Wikimedia Commons. .ico and PNGs under 96px are rejected.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const CLIENTS = JSON.parse(readFileSync("src/data/mail-clients.json", "utf8"));
const OUT_DIR = "public/mail-logos";
const OUT_JSON = "src/data/mail-logos.json";
const logos = existsSync(OUT_JSON) ? JSON.parse(readFileSync(OUT_JSON, "utf8")) : {};
const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));
const UA = { "User-Agent": "browserwall-logo-fetcher/1.0 (personal project)" };
mkdirSync(OUT_DIR, { recursive: true });

const OVERRIDES = {
  thunderbird: ["https://raw.githubusercontent.com/thunderbird/thunderbird-website/main/assets/logo/thunderbird-logo.svg"],
  "k-9-mail": ["https://raw.githubusercontent.com/thunderbird/thunderbird-android/main/app-k9mail/src/main/res/mipmap-xxxhdpi/ic_launcher.png"],
  "vivaldi-mail": ["https://vivaldi.com/wp-content/uploads/Vivaldi_browser_logo_v3.svg"],
  fastmail: ["https://www.fastmail.com/favicon.svg"],
  "zoho-mail": ["https://www.zohowebstatic.com/sites/zweb/images/mail/mail-logo.png"],
  "apple-mail": ["https://cdn.simpleicons.org/apple/ffffff"],
  betterbird: ["https://www.betterbird.eu/betterbird.svg"],
  mailspring: ["https://raw.githubusercontent.com/Foundry376/Mailspring/master/app/build/resources/linux/icons/512.png"],
  geary: ["https://dl.flathub.org/media/org/gnome/Geary.desktop/684945da4dbb7e357b131078c591470a/icons/128x128/org.gnome.Geary.desktop.png"],
  "em-client": ["https://upload.wikimedia.org/wikipedia/commons/3/37/EM_Client_logo.png"],
  "centrum-email": ["https://hpx-cdn.xsd.cz/favicon/centrum/centrum-196x196.png"],
  mailmate: ["https://freron.com/images/MailMate_128.png"],
};

const EXT = { "image/svg+xml": "svg", "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg", "image/gif": "gif", "image/avif": "avif" };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const current = (c) => logos[c.id]?.file ?? null;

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
    else return null;
  }
  if (type === "image/svg+xml" && /<script|<foreignObject/i.test(buf.toString("utf8"))) return null;
  if (type === "image/png") {
    const size = pngSize(buf);
    if (!size || size.w < 96 || size.h < 96) return null;
  }
  return { buf, ext: EXT[type], type };
}

/** App Store artwork: the big 512px icon in the page's og:image. */
async function appStoreCandidates(link) {
  if (!link) return [];
  const r = await get(link);
  if (!r.ok) return [];
  const html = await r.text();
  const img = html.match(/property="og:image"\s+content="([^"]+)"/)?.[1] ?? html.match(/content="([^"]+)"\s+property="og:image"/)?.[1];
  return img && /mzstatic\.com/.test(img) ? [img] : [];
}

/** Google Play icon (og:image on play-lh). */
async function playCandidates(link) {
  if (!link) return [];
  const r = await get(link);
  if (!r.ok) return [];
  const img = (await r.text()).match(/property="og:image" content="([^"]+)"/)?.[1];
  return img && /play-lh\.googleusercontent\.com/.test(img) ? [img] : [];
}

/** Icons declared by the product's own site: SVG first, then the largest touch/manifest icon. */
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

/** The icon a project ships in its own repository. */
async function repoCandidates(repo) {
  if (!repo) return [];
  const gh = repo.match(/github\.com\/([^/]+)\/([^/?#]+)/);
  if (!gh) return [];
  const api = `https://api.github.com/repos/${gh[1]}/${gh[2]}/git/trees/HEAD?recursive=1`;
  const json = await (await get(api)).json().catch(() => null);
  const hits = (json?.tree ?? [])
    .filter((t) => /(^|\/)(ic_launcher|app_icon|logo)[^/]*\.(png|svg|webp)$/i.test(t.path) && (t.size ?? 0) > 2000)
    .sort((a, b) => (b.path.includes("xxxhdpi") ? 1 : 0) - (a.path.includes("xxxhdpi") ? 1 : 0) || (b.size ?? 0) - (a.size ?? 0));
  return hits.slice(0, 3).map((t) => `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/HEAD/${t.path}`);
}

async function commonsCandidates(name) {
  const key = norm(name);
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(`${name} logo`)}&prop=imageinfo&iiprop=url&iiurlwidth=256`;
  const json = await (await get(api)).json().catch(() => null);
  return Object.values(json?.query?.pages ?? {})
    .filter((p) => norm(p.title).includes(key.slice(0, 8)) && /logo|icon/.test(norm(p.title)))
    .map((p) => p.imageinfo?.[0]?.thumburl ?? p.imageinfo?.[0]?.url)
    .filter(Boolean);
}

let changed = 0;
for (const c of CLIENTS) {
  if (only.length && !only.includes(c.id)) continue;
  if (current(c) && !force) continue;

  const candidates = [
    ...(OVERRIDES[c.id] ?? []),
    ...(await playCandidates(c.links?.play)),
    ...(await appStoreCandidates(c.links?.["app-store"])),
    ...(await siteCandidates(c.links?.website)),
    ...(await repoCandidates(c.links?.repo)),
    ...(await commonsCandidates(c.name)),
  ];
  let saved = null;
  for (const url of candidates) {
    const dl = await download(url);
    if (!dl) continue;
    saved = { url, ...dl };
    break;
  }
  if (!saved) {
    console.log(`SKIP ${c.id} (${c.name}): no usable icon`);
    continue;
  }
  const file = `/mail-logos/${c.id}.${saved.ext}`;
  writeFileSync(`public${file}`, saved.buf);
  logos[c.id] = { file, source: saved.url };
  changed++;
  console.log(`OK   ${c.id}: ${file} (${saved.type})`);
}

const sorted = Object.fromEntries(Object.entries(logos).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT_JSON, JSON.stringify(sorted, null, 2) + "\n");
console.log(`\n${changed} logos written, ${Object.keys(sorted).length} in ${OUT_JSON}`);
