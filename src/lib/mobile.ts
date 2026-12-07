// Ranking, categories and SEO helpers for mobile.browserwall.org.
// The mobile wall reuses the same editorial scores as the desktop wall, but ranks by what
// matters on a phone: platform, store, extensions, data use and privacy defaults.
import { mobileBrowsers, mById, isRecommended, isDailyDriver, storesOf, type MobileBrowser, type Platform, type Scores, type StoreId, type Tag } from "../data/mobile";

/** mobile.browserwall.org is built as /mobile/* and served at the root of the subdomain (see worker/index.js). */
export const MOBILE_ORIGIN = "https://mobile.browserwall.org";
export const DESKTOP_ORIGIN = "https://browserwall.org";
/** Link to a mobile page: root-relative on the subdomain, prefixed in `astro dev` where one host serves both. */
export const mlink = (path: string) => (import.meta.env.DEV ? `/mobile${path}` : path);
export const mAbs = (path: string) => new URL(path, MOBILE_ORIGIN).href;
export const YEAR = new Date().getFullYear();
export const UPDATED = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
export const MOBILE_SITE_NAME = "browserwall mobile";

/** Titles are cut at ~60 characters by search engines; the brand suffix only counts when it fits. */
export function mTitle(...candidates: string[]): string {
  const brand = " – browserwall";
  return candidates.find((c) => c.length + brand.length <= 60)?.concat(brand) ?? candidates[candidates.length - 1];
}

// ---------------------------------------------------------------------------- JSON-LD
const origin = MOBILE_ORIGIN;
export const siteLd = () => ({ "@type": "WebSite", "@id": `${origin}/#website`, name: MOBILE_SITE_NAME, url: `${origin}/`, inLanguage: "en",
  description: "Every browser you can install on a phone, scored: iOS, Android, F-Droid and Linux phones.",
  potentialAction: { "@type": "SearchAction", target: `${origin}/?q={search_term_string}`, "query-input": "required name=search_term_string" } });
export const webpageLd = (path: string, name: string, description: string) => ({ "@type": "WebPage", "@id": `${mAbs(path)}#webpage`, url: mAbs(path), name, description, inLanguage: "en", isPartOf: { "@id": `${origin}/#website` } });
export const breadcrumbLd = (trail: { name: string; path: string }[]) => ({ "@type": "BreadcrumbList",
  itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: mAbs(t.path) })) });
export const itemListLd = (name: string, browsers: MobileBrowser[], path?: string) => ({ "@type": "ItemList", name, ...(path ? { url: mAbs(path) } : {}),
  numberOfItems: browsers.length,
  itemListElement: browsers.map((b, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "SoftwareApplication", name: b.name,
    applicationCategory: "BrowserApplication", operatingSystem: b.platforms.map((p) => (p === "ios" ? "iOS" : p === "android" ? "Android" : "Linux")).join(", "),
    ...(b.logo ? { image: mAbs(b.logo) } : {}), ...(b.website ? { url: b.website } : {}) } })) });
export const faqLd = (faq: { q: string; a: string }[]) => ({ "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q,
  acceptedAnswer: { "@type": "Answer", text: f.a } })) });
export const softwareLd = (b: MobileBrowser) => ({ "@type": "SoftwareApplication", name: b.name, applicationCategory: "BrowserApplication",
  operatingSystem: b.platforms.map((p) => (p === "ios" ? "iOS" : p === "android" ? "Android" : "Linux")).join(", "),
  description: b.description, ...(b.logo ? { image: mAbs(b.logo) } : {}),
  offers: { "@type": "Offer", price: b.price ? "0" : "0", priceCurrency: "USD", description: b.price?.note ?? "Free" },
  ...(b.website ? { url: b.website } : {}), ...(b.repo ? { sameAs: [b.repo] } : {}) });

// ---------------------------------------------------------------------------- ranking
const names = (bs: MobileBrowser[], n = 3) => bs.slice(0, n).map((b) => b.name).join(", ").replace(/, ([^,]*)$/, " and $1");

export interface MobileCategory {
  slug: string; // /best/<slug>
  title: string; // includes {year}
  short: string;
  intro: string;
  how: string;
  /** Relative importance of the five score axes. Omitted axes count 0. */
  weights: Partial<Record<keyof Scores, number>>;
  platforms?: Platform[];
  stores?: StoreId[];
  tags?: Tag[];
  openSource?: boolean;
  /** Skip single-purpose browsers (Tor, one-tab Focus) that can't be a daily driver. */
  generalOnly?: boolean;
  filter?: (b: MobileBrowser) => boolean;
  answer?: (top: MobileBrowser[]) => string;
  faq?: { q: string; a: (top: MobileBrowser[]) => string }[];
}

/** Weighted average of the 1-5 scores, ties broken by wall order (popularity). */
export function mobileScore(b: MobileBrowser, weights: Partial<Record<keyof Scores, number>>): number {
  let sum = 0, total = 0;
  for (const [axis, w] of Object.entries(weights) as [keyof Scores, number][]) {
    if (!w) continue;
    sum += (b.scores[axis] as number) * w;
    total += w;
  }
  return total ? sum / total : 0;
}

export const eligibleFor = (c: MobileCategory) => mobileBrowsers.filter((b) =>
  isRecommended(b)
  && (!c.platforms || c.platforms.some((p) => b.platforms.includes(p)))
  && (!c.stores || c.stores.some((s) => storesOf(b).includes(s)))
  && (!c.tags || c.tags.every((t) => b.tags.includes(t)))
  && (!c.openSource || b.openSource)
  && (!c.generalOnly || isDailyDriver(b))
  && (!c.filter || c.filter(b)));

export function rankMobile(c: MobileCategory): MobileBrowser[] {
  return eligibleFor(c)
    .map((b) => ({ b, s: mobileScore(b, c.weights) }))
    .sort((x, y) => y.s - x.s || x.b.rank - y.b.rank)
    .map((x) => x.b);
}

const fill = (s: string) => s.replace(/\{year\}/g, String(YEAR));

/** Short, factual reasons this browser places well in a category. */
export function reasonsFor(b: MobileBrowser, c: MobileCategory): string[] {
  const out: string[] = [];
  const axes = (Object.entries(c.weights) as [keyof Scores, number][]).filter(([, w]) => w > 0)
    .map(([axis, w]) => ({ axis, w, s: b.scores[axis] as number }))
    .filter((a) => a.s >= 4).sort((x, y) => y.s - x.s || y.w - x.w);
  for (const a of axes.slice(0, 3)) out.push({ privacy: "Privacy", experience: "Polish", customisation: "Customisation", lightness: "Lightness", minimalism: "Minimal interface" }[a.axis] + ` ${a.s}/5`);
  if (b.openSource && c.openSource) out.push("open source");
  if (b.extensions === "full" && c.tags?.includes("extensions")) out.push("runs add-ons");
  return out;
}

export const mobileCategories: MobileCategory[] = [
  { generalOnly: true, slug: "browsers", short: "Best mobile browsers overall", title: "The best mobile browsers in {year}",
    intro: "Every phone browser we track, ranked with balanced priorities: privacy and out-of-box experience first, then customisation, lightness and a calm interface.",
    how: "Privacy and out-of-box experience at \"Somewhat\", customisation and lightness at \"A little\", on Android, iOS or a Linux phone.",
    weights: { privacy: 3, experience: 3, customisation: 1.5, lightness: 1, minimalism: 1 },
    answer: (t) => `With balanced priorities across Android and iOS, our top picks are ${names(t)}.`,
    faq: [{ q: "What is the best mobile browser in {year}?", a: (t) => `${names(t)} take the top spots. On iPhone every browser uses WebKit, so pick on privacy defaults, interface and sync with your desktop. On Android the engine and extension support differ too.` },
      { q: "Can I install any browser on iPhone?", a: () => "Only through the App Store, and every browser there is built on Apple's WebKit engine. Alternative browser engines are now allowed in the EU under the Digital Markets Act, but almost no mainstream app ships one." }] },
  { generalOnly: true, slug: "android", short: "Best Android browsers", title: "The best Android browsers in {year}",
    intro: "Android lets browsers bring their own engine, so Gecko and de-googled Chromium forks are real options here.",
    how: "Privacy, out-of-box experience and customisation weighted equally, on Android only.", platforms: ["android"],
    weights: { privacy: 3, experience: 3, customisation: 2, lightness: 1, minimalism: 1 },
    answer: (t) => `Our Android picks are ${names(t)}.`,
    faq: [{ q: "What is the best browser for Android?", a: (t) => `${names(t)} lead our Android ranking. Firefox-based browsers are the only mainstream ones that still run proper add-ons; Chromium forks are faster and block ads, but lag behind Chromium security updates by a few days.` },
      { q: "Do Android browsers support extensions?", a: () => "Firefox for Android and its forks support add-ons from Mozilla's catalogue, and a few Chromium forks load Chrome extensions. Chrome, Brave, Edge and Opera on Android do not." }] },
  { generalOnly: true, slug: "ios", short: "Best iPhone browsers", title: "The best browsers for iPhone and iPad in {year}",
    intro: "Every browser on iPhone is WebKit under the hood, so this list ranks interfaces, privacy defaults, content blockers and sync rather than engines.",
    how: "Privacy and out-of-box experience weighted heavily, with customisation and a calm interface after that; iOS only.", platforms: ["ios"],
    weights: { privacy: 3, experience: 3, customisation: 1, lightness: 1, minimalism: 2 },
    answer: (t) => `Our iOS picks are ${names(t)}.`,
    faq: [{ q: "What is the best browser for iPhone?", a: (t) => `${names(t)} come out on top. All of them render with WebKit, so the differences are the tab bar, ad blocking, tracker protection and which desktop browser they sync with.` },
      { q: "Is Chrome on iPhone different from Chrome on Android?", a: () => "Yes. On Android Chrome runs Google's Blink engine and its full feature set; on iOS Apple requires WebKit, so Chrome is a Google interface over Apple's engine, without Chrome extensions." }] },
  { slug: "privacy", short: "Most private mobile browsers", title: "The most private mobile browsers in {year}",
    intro: "Phones leak more than desktops: advertising IDs, push notifications and an app store account. These browsers keep the browser itself quiet.",
    how: "Privacy weighted at double, then out-of-box experience; no browser with a data-driven owner makes the cut.", weights: { privacy: 5, experience: 2, customisation: 1, lightness: 1, minimalism: 1 },
    filter: (b) => b.scores.privacy >= 4,
    answer: (t) => `For privacy on a phone, start with ${names(t)}.`,
    faq: [{ q: "Which mobile browser is the most private?", a: (t) => `${names(t)} score highest on privacy: no data-driven business model, tracker blocking on by default and, where the platform allows it, no Google services.` },
      { q: "Is a private browser enough on a phone?", a: () => "No. The operating system and your app store account see a lot that the browser can't hide. On iOS, installing a content blocker alongside the browser and turning off the advertising identifier covers most of the rest." }] },
  { slug: "open-source", short: "Best open-source mobile browsers", title: "The best open-source mobile browsers in {year}",
    intro: "Browsers you can read, build and audit, for Android and for Linux phones.",
    how: "Balanced scores, open-source code only, and only projects that ship security updates.", weights: { privacy: 3, experience: 2, customisation: 2, lightness: 1, minimalism: 1 },
    openSource: true,
    answer: (t) => `The strongest open-source picks are ${names(t)}.`,
    faq: [{ q: "What is the best open-source Android browser?", a: (t) => `${names(t)} top the open-source list. Cromite and Ironfox are hardened Chromium and Firefox builds; Fennec F-Droid is the closest thing to stock Firefox without Google's services.` },
      { q: "Are open-source browsers on Android up to date?", a: () => "Usually a few days to a few weeks behind upstream Chromium or Firefox. That gap matters for security fixes, so check the project's release page before relying on it for sensitive accounts." }] },
  { slug: "f-droid", short: "Best browsers on F-Droid", title: "The best browsers you can install from F-Droid in {year}",
    intro: "F-Droid builds apps from source and refuses proprietary libraries, which rules most browsers out. These are the ones that make it.",
    how: "Privacy and lightness first, F-Droid or a documented F-Droid repo required.", stores: ["f-droid", "izzy", "github"],
    weights: { privacy: 4, experience: 2, customisation: 2, lightness: 1, minimalism: 1 },
    answer: (t) => `Install ${names(t)} from F-Droid first.`,
    faq: [{ q: "Which browsers are on F-Droid?", a: (t) => `${t.map((b) => b.name).join(", ")}. The catalogue is small because F-Droid builds every app from source and bans proprietary blobs.` },
      { q: "Is F-Droid safe for browsers?", a: () => "F-Droid signs the builds it makes and publishes the recipe, so updates are trustworthy. The catch is speed: security fixes arrive after the maintainer tags a release and F-Droid rebuilds it, sometimes weeks later." }] },
  { slug: "lightweight", short: "Lightest mobile browsers", title: "The lightest mobile browsers in {year}",
    intro: "Small downloads, low memory use and fewer background processes: for old phones, small batteries and metered data.",
    how: "Lightness weighted at triple, with out-of-box experience next; low-data browsers are included.", weights: { lightness: 4, experience: 2, privacy: 1, minimalism: 1 },
    answer: (t) => `For a small, fast download and light memory use, try ${names(t)}.`,
    faq: [{ q: "What is the lightest mobile browser?", a: (t) => `${names(t)} use the least memory and storage. Opera Mini goes further and renders pages on a server, which is the fastest option on a 2G or 3G connection.` },
      { q: "Does a lightweight browser save battery?", a: () => "Less memory and fewer background features help, but screen brightness and the mobile radio usually dominate. A browser that blocks ads and heavy scripts saves more than a small APK does." }] },
  { slug: "minimal", short: "Most minimal mobile browsers", title: "The most minimal mobile browsers in {year}",
    intro: "No news feed, no wallet, no shopping tab: browsers that show the page and get out of the way.",
    how: "Minimalism weighted at double, then out-of-box experience and privacy.", weights: { minimalism: 4, experience: 2, privacy: 1, lightness: 1 },
    answer: (t) => `The calmest interfaces belong to ${names(t)}.`,
    faq: [{ q: "Which mobile browser has the least clutter?", a: (t) => `${names(t)} keep the interface to a tab bar and a menu. Everything else here ships a feed, a rewards programme or an AI sidebar that you have to switch off.` }] },
  { slug: "extensions", short: "Mobile browsers with extensions", title: "Mobile browsers that run extensions in {year}",
    intro: "Add-ons on a phone are rare: Apple allows them only as Safari extensions, and Google's Android browsers dropped Chromium extension support. These are the exceptions.",
    how: "Customisation and privacy first, limited to browsers that can install add-ons.", tags: ["extensions"],
    weights: { customisation: 3, privacy: 3, experience: 2, lightness: 1 },
    answer: (t) => `For add-ons on a phone, choose ${names(t)}.`,
    faq: [{ q: "Can I install extensions on a mobile browser?", a: (t) => `Yes, in ${t.map((b) => b.name).join(", ")}. Firefox for Android and its forks use Mozilla's add-on catalogue; some Chromium forks load Chrome extensions, though most store extensions expect a desktop. On iOS, Safari extensions work in any browser that supports them.` }] },
  { slug: "linux", short: "Best browsers for Linux phones", title: "The best browsers for Linux phones in {year}",
    intro: "For the Librem 5, PinePhone and other Linux phones: browsers that work with a touchscreen and ship from the distribution's own store.",
    how: "Out-of-box experience and lightness first, limited to browsers packaged for mobile Linux distributions.", platforms: ["linux"],
    weights: { experience: 3, lightness: 3, privacy: 2, minimalism: 1 },
    answer: (t) => `On a Linux phone, start with ${names(t)}.`,
    faq: [{ q: "What browser should I use on a Linux phone?", a: (t) => `${names(t)} are the practical choices. Firefox and Epiphany are packaged everywhere; Angelfish and Morph are the touch-friendly Plasma Mobile and Ubuntu Touch browsers built on QtWebEngine.` },
      { q: "Do Linux phone browsers support mobile sites?", a: () => "Most are desktop browsers adapted to a small screen. They identify as desktop browsers unless you set a mobile user agent by hand, which some sites need." }] },
];

export const categoryBySlug = new Map(mobileCategories.map((c) => [c.slug, c]));
export const fillYear = fill;
export const topPicks = (c: MobileCategory, n = 3) => rankMobile(c).slice(0, n);
export const mobileById = mById;
