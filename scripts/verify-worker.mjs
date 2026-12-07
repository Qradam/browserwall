// Checks worker/index.js host routing against the built site: node scripts/verify-worker.mjs
// Needs `npm run build` first. Emulates Cloudflare's static assets (html_handling: auto-trailing-slash,
// not_found_handling: 404-page) so redirects, rewrites, Markdown negotiation and the mobile 404 are covered.
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import worker from "../worker/index.js";

const TYPES = { ".html": "text/html; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };

async function readAsset(pathname) {
  const p = decodeURIComponent(pathname);
  const candidates = p.endsWith("/") ? [`${p}index.html`] : extname(p) ? [p] : [p, `${p}.html`, `${p}/index.html`];
  for (const c of candidates) {
    try {
      const body = await readFile(join("dist", c));
      return new Response(body, { status: 200, headers: { "Content-Type": TYPES[extname(c)] ?? "application/octet-stream" } });
    } catch {}
  }
  const body = await readFile(join("dist", "404.html")).catch(() => "<h1>404</h1>");
  return new Response(body, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

const env = { ASSETS: { fetch: async (input) => readAsset(new URL(input.url ?? input).pathname) } };

const fail = [];
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) fail.push(msg); };
const get = (url, headers = {}) => worker.fetch(new Request(url, { headers }), env);

// Desktop host is unchanged.
let res = await get("https://browserwall.org/wall");
check(res.status === 200 && (await res.text()).includes("browserwall"), "desktop /wall still 200");
res = await get("https://browserwall.org/quiz");
check(res.status === 200, "desktop /quiz resolves to quiz.html");
res = await get("https://browserwall.org/sitemap.xml");
check(res.status === 200 && (await res.text()).includes("<loc>https://browserwall.org/</loc>"), "desktop sitemap is desktop-only");
res = await get("https://browserwall.org/index.md");
check(res.status === 200, "desktop .md copy is served");

// The built mobile section is not a public URL on the desktop host.
res = await get("https://browserwall.org/mobile/wall");
check(res.status === 301 && res.headers.get("Location") === "https://mobile.browserwall.org/wall", `desktop /mobile/* redirects (${res.headers.get("Location")})`);
res = await get("https://browserwall.org/mobile");
check(res.status === 301 && res.headers.get("Location") === "https://mobile.browserwall.org/", "desktop /mobile redirects to the subdomain root");

// Mobile host serves the mobile section at /.
res = await get("https://mobile.browserwall.org/");
const home = await res.text();
check(res.status === 200 && home.includes('rel="canonical" href="https://mobile.browserwall.org/"'), "mobile / serves the mobile home with its own canonical");
check(home.includes("Every browser you can put on a phone"), "mobile home renders its h1");
check(home.includes('href="/android"') && home.includes('href="/stores"'), "mobile nav links are root-relative (rewritten to the mobile section)");

res = await get("https://mobile.browserwall.org/browsers/firefox-mobile");
check(res.status === 200 && (await res.text()).includes('href="https://mobile.browserwall.org/browsers/firefox-mobile"'), "mobile profile resolves and self-canonicals");
res = await get("https://mobile.browserwall.org/sitemap.xml");
check(res.status === 200 && (await res.text()).includes("<loc>https://mobile.browserwall.org/</loc>"), "mobile sitemap is mobile-only");
res = await get("https://mobile.browserwall.org/robots.txt");
check(res.status === 200 && (await res.text()).includes("Sitemap: https://mobile.browserwall.org/sitemap.xml"), "mobile robots.txt points at the mobile sitemap");
res = await get("https://mobile.browserwall.org/llms.txt");
check(res.status === 200 && (await res.text()).includes("# browserwall mobile"), "mobile llms.txt is its own file");

// Build paths are canonicalised on the subdomain.
res = await get("https://mobile.browserwall.org/mobile/stores");
check(res.status === 301 && res.headers.get("Location") === "https://mobile.browserwall.org/stores", "mobile host strips a /mobile prefix");

// Markdown negotiation on both hosts.
res = await get("https://mobile.browserwall.org/browsers/firefox-mobile", { Accept: "text/markdown" });
const md = await res.text();
check(res.status === 200 && (res.headers.get("Content-Type") ?? "").startsWith("text/markdown"), "mobile profile returns Markdown on Accept");
check(md.includes("url: https://mobile.browserwall.org/browsers/firefox-mobile"), "mobile Markdown keeps the mobile URL");
check(!md.includes("https://browserwall.org/browsers/"), "mobile Markdown links stay on the mobile host");

// Unknown pages get the mobile 404, not the desktop one.
res = await get("https://mobile.browserwall.org/nope");
const notFound = await res.text();
check(res.status === 404 && notFound.includes("<title>Page not found – browserwall mobile"), "unknown mobile URL returns the mobile 404 page");

// Every URL in the mobile sitemap must resolve through the host rewrite.
const mobileSitemap = await readFile("dist/mobile/sitemap.xml", "utf8");
const mobileUrls = [...mobileSitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const broken = [];
for (const u of mobileUrls) {
  const r = await get(u);
  if (r.status !== 200) broken.push(`${u} -> ${r.status}`);
}
check(mobileUrls.length > 50 && broken.length === 0, `every mobile sitemap URL resolves (${mobileUrls.length}) ${broken.slice(0, 3).join(", ")}`);

console.log(fail.length ? `\n${fail.length} failed` : "\nall worker checks passed");
process.exit(fail.length ? 1 : 0);
