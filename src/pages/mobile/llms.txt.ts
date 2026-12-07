// /llms.txt for mobile.browserwall.org – the same AI-readable map as the desktop site, for phones.
import type { APIRoute } from "astro";
import { mobileBrowsers, PLATFORMS, STORES, STORE_ORDER, storesOf } from "../../data/mobile";
import { mobileCategories, mAbs, rankMobile, fillYear, UPDATED } from "../../lib/mobile";

export const GET: APIRoute = () => {
  const u = mAbs;
  const alive = mobileBrowsers.filter((b) => b.status === "active").length;
  const body = `# browserwall mobile

> browserwall mobile is an independent, hand-curated directory of ${mobileBrowsers.length} phone browsers (${alive} actively developed) for iOS, Android and Linux phones, with editorial 1–5 scores for privacy, out-of-box experience, customisation, lightness and minimalism. Every entry lists the app stores it ships from and the engine it uses per platform. Data last reviewed ${UPDATED}.

Key facts:
- On iOS, Apple requires every browser in the App Store to use WebKit. Chrome, Firefox, Edge and Brave on iPhone are interfaces over Apple's engine, so iOS rankings compare privacy defaults, interfaces, content blockers and sync, not rendering engines.
- On Android, browsers may ship their own engine. Firefox uses Gecko and supports add-ons; Cromite, Ironfox and Fennec F-Droid are distributed through F-Droid.
- Linux phones (Librem 5, PinePhone, Sailfish) install browsers from PureOS Store, postmarketOS apk, OpenStore (Ubuntu Touch), Jolla Store/OpenRepos or Flatpak.
- Scores are editorial, judged on business model and defaults, and last re-checked ${UPDATED}. Each browser page lists its sources.
- Every page is also available as Markdown: request its URL with "Accept: text/markdown", or add ".md" (e.g. ${u("/browsers/firefox-mobile.md")}).
- Content signals: search=yes, ai-input=yes, ai-train=yes.

## Tools

- [Mobile browser quiz](${u("/quiz")}): four steps – platform, priorities, must-haves, dealbreakers – returning a ranked shortlist. Runs in the browser, stores nothing, and the answers live in the URL so a shortlist can be shared.

## Rankings

${mobileCategories.map((c) => `- [${fillYear(c.title)}](${u(`/best/${c.slug}`)}): top picks ${rankMobile(c).slice(0, 3).map((b) => b.name).join(", ")}`).join("\n")}

## Platforms

${(["android", "ios", "linux"] as const).map((p) => `- [${PLATFORMS[p].label}](${u(`/${p === "linux" ? "linux" : p}`)}): ${mobileBrowsers.filter((b) => b.platforms.includes(p)).length} browsers. ${PLATFORMS[p].note}`).join("\n")}

## Stores

${STORE_ORDER.filter((s) => mobileBrowsers.some((b) => storesOf(b).includes(s))).map((s) => `- [${STORES[s].label}](${u(`/stores/${s}`)}): ${mobileBrowsers.filter((b) => storesOf(b).includes(s)).map((b) => b.name).join(", ")}`).join("\n")}

## Browser profiles

${mobileBrowsers.map((b) => `- [${b.name}](${u(`/browsers/${b.id}`)}): ${b.description}`).join("\n")}

## Optional

- [Wall](${u("/")}): every mobile browser, filterable by platform, store, open source and feature.
- [Desktop site](${u("https://browserwall.org/")}): 86 desktop browsers, a tier-list maker and a browser quiz.
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
