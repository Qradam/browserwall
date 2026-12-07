// /sitemap.xml for mobile.browserwall.org. The mobile pages are built under /mobile/* on the
// main domain, so they must not appear in the desktop sitemap: cross-host entries are ignored.
import type { APIRoute } from "astro";
import { mobileBrowsers, STORE_ORDER, storesOf } from "../../data/mobile";
import { mobileCategories, mAbs } from "../../lib/mobile";

export const GET: APIRoute = () => {
  const day = new Date().toISOString().slice(0, 10);
  const pages: [string, string][] = [
    ["/", "1.0"], ["/quiz", "1.0"], ["/best", "0.8"], ["/stores", "0.7"],
    ["/android", "0.9"], ["/ios", "0.9"], ["/linux", "0.8"],
    ...mobileCategories.map((c) => [`/best/${c.slug}`, "0.8"] as [string, string]),
    ...mobileBrowsers.map((b) => [`/browsers/${b.id}`, b.status === "discontinued" ? "0.3" : "0.6"] as [string, string]),
    ...STORE_ORDER.filter((s) => mobileBrowsers.some((b) => storesOf(b).includes(s))).map((s) => [`/stores/${s}`, "0.5"] as [string, string]),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([p, pr]) => `  <url><loc>${mAbs(p)}</loc><lastmod>${day}</lastmod><priority>${pr}</priority></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
