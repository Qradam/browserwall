// News posts (/news/<slug>): browser releases and browserwall site updates.
// Each post is a hand-written page in src/pages/news/<slug>.astro; this registry feeds the index, RSS, sitemap,
// llms.txt and the "In the news" block on browser profiles. Keep it sorted newest first.
import { abs } from "./seo";

export type NewsKind = "release" | "industry" | "site";
export interface NewsPost {
  slug: string;
  title: string; // H1 and RSS title
  short: string; // link text in lists and the footer
  description: string; // meta description and RSS summary
  date: string; // YYYY-MM-DD, publish date
  updated?: string; // YYYY-MM-DD, last meaningful edit
  kind: NewsKind;
  browsers: string[]; // browser ids the post is about
}

export const NEWS_KINDS: Record<NewsKind, string> = { release: "Release", industry: "Industry", site: "Site update" };

export const NEWS: NewsPost[] = [
  { slug: "arc-shutdown-complete", kind: "industry", date: "2026-12-23", browsers: ["arc", "dia", "zen-browser", "cra", "dew"],
    title: "Arc is gone: desktop Arc no longer opens, and Arc Search is off Google Play",
    short: "Arc has shut down",
    description: "On December 22, 2026 The Browser Company shut Arc down. Mac and Windows builds no longer work, accounts are deactivated, and Arc Search for Android left the Play Store. What still works, and where to go next." },
  { slug: "ladybird-extensions", kind: "release", date: "2026-12-22", browsers: ["ladybird"],
    title: "Ladybird can install extensions now, including uBlock Origin, still as an alpha",
    short: "Ladybird gets extensions",
    description: "Ladybird 2026.51.0 (December 16, 2026) added install-from-file extensions, service workers and DNS over HTTPS. 2026.52.0 followed on December 22 with extension sidebars and native messaging. There is still no store, and it is still an alpha." },
  { slug: "mcafee-sentry-launch", kind: "release", date: "2026-12-16", browsers: ["mcafee-sentry"],
    title: "McAfee launches Sentry, a free Chromium browser built around scam and tracker warnings",
    short: "McAfee Sentry launches",
    description: "McAfee Sentry shipped on December 16, 2026 for Windows and macOS in the US. It is a real Chromium browser with tracker blocking and download warnings, no required account, and no published Sentry-specific privacy notice yet." },
  { slug: "cra-1-0-iphone", kind: "release", date: "2026-12-15", browsers: ["cra", "arc"],
    title: "Cra hits 1.0 on the Mac, and its open-source iPhone browser is already on the App Store",
    short: "Cra 1.0 and Cra for iPhone",
    description: "Cra 1.0 (December 15, 2026) is the stable open-source Arc clone for macOS, with tab containers and a one-step Arc import. Cra for iPhone is a separate WebKit browser with ad blocking and on-device Browse for Me." },
  { slug: "apple-app-replacement-ios-engines", kind: "industry", date: "2026-12-15", browsers: ["firefox", "google-chrome", "safari"],
    title: "Apple's App Replacement could finally let EU Firefox and Chrome users keep their data",
    short: "Apple App Replacement and iPhone engines",
    description: "iOS 27.2 added App Replacement on December 14, 2026: a developer can move users to a second app and keep data and settings. That was the missing piece in Apple's EU engine rules. Mozilla and Google have not said they will use it." },
  { slug: "safari-27-3-vertical-tabs", kind: "release", date: "2026-12-14", browsers: ["safari", "safari-technology-preview"],
    title: "Safari 27.3 adds Vertical Tabs, Adaptive Dark Mode and Siri actions for tabs",
    short: "Safari 27.3: Vertical Tabs and Adaptive Dark Mode",
    description: "Safari 27.3 shipped on December 14, 2026 with Vertical Tabs on Mac, iPad and iPhone Duo, Adaptive Dark Mode for sites that lack a dark theme, and Siri actions that can read a page and manage tabs." },
  { slug: "zen-1-26b-locked-spaces", kind: "release", date: "2026-12-14", browsers: ["zen-browser", "arc", "firefox"],
    title: "Zen 1.26b adds Touch ID and Windows Hello space locks, plus per-pane split toolbars",
    short: "Zen 1.26b: locked spaces and split toolbars",
    description: "Zen Browser 1.26b (December 10, 2026) moves to Firefox 162, lets you lock workspaces with Touch ID or Windows Hello, gives every split-view pane its own address bar, and adds a localhost developer bar." },
  { slug: "opera-webmcp", kind: "release", date: "2026-12-14", browsers: ["opera", "opera-gx", "opera-air", "opera-neon"],
    title: "Opera becomes the first browser to support WebMCP, letting sites hand tools to its AI",
    short: "Opera ships WebMCP for site AI tools",
    description: "Announced on December 10, 2026 across Opera One, GX, Air and Neon: websites can declare actions via the draft WebMCP standard so Opera AI and Neon Chat call them directly instead of scraping the page." },
  { slug: "helium-0-23-widevine", kind: "release", date: "2026-12-14", browsers: ["helium"],
    title: "Helium 0.23.1 moves to Chromium 159 and finally adds opt-in Widevine DRM",
    short: "Helium 0.23.1: Chromium 159 and opt-in Widevine",
    description: "Helium 0.23.0 and 0.23.1 (December 7–9, 2026) upgrade to Chromium 159, strip more Google services and dead web APIs, and add an opt-in Widevine prompt so Netflix and Spotify work if you allow them." },
  { slug: "firefox-162-arc-import", kind: "release", date: "2026-12-14", browsers: ["firefox", "arc", "zen-browser", "floorp", "waterfox", "librewolf"],
    title: "Firefox 162 locks out the Nova opt-out, strips copied link trackers and imports Arc",
    short: "Firefox 162: Arc import and Nova locked",
    description: "Firefox 162 (December 8, 2026) adds an Arc importer two weeks before Arc shuts down, strips tracking parameters on copy-URL shortcuts, locks the browser.nova.enabled toggle and fixes 114 security flaws." },
  { slug: "browserwall-mobile-launch", kind: "site", date: "2026-12-07", browsers: [],
    title: "browserwall mobile is live: phone browsers, scored and mapped to their stores",
    short: "browserwall mobile is live",
    description: "A second wall for phones: phone browsers for iOS, Android and Linux, scored on the same five axes as the desktop wall, with the App Store, Play, F-Droid, OpenStore and package-manager routes each one actually has." },
  { slug: "chrome-159-two-week-releases", kind: "release", date: "2026-12-07", browsers: ["google-chrome", "chrome-canary", "helium", "opera"],
    title: "Chrome 159 arrives after a 229-fix update, and two-week releases are now the norm",
    short: "Chrome 159 and the two-week rhythm",
    description: "Chrome 158 took 229 security fixes on December 1, 21 of them critical. Chrome 159 followed on December 8 and 160 is due January 5, because Chrome has shipped majors every two weeks since September 2026. What the faster cadence means for forks." },
  { slug: "brave-sues-google-browser-competition-dma", kind: "industry", date: "2026-12-07", browsers: ["brave", "google-chrome", "safari", "firefox"],
    title: "Brave sues Google over default search, as Brussels names browsers a DMA priority",
    short: "Brave v. Google, and the EU's browser priority",
    description: "Brave filed a US antitrust complaint over the default search deals a judge already condemned. Days earlier the European Commission told Open Web Advocacy that browser competition is a Digital Markets Act priority. Both are promises of enforcement, not enforcement." },
  { slug: "dew-browser-launch", kind: "release", date: "2026-12-06", browsers: ["dew", "arc", "zen-browser", "dia"],
    title: "Dew launches as an Arc alternative, nineteen days before Arc stops working",
    short: "Dew: the Arc successor, Mac only",
    description: "Dew launched on December 3, 2026 from SigmaOS's former CEO: WebKit and Chromium in one app, agents with MCP tools, workspaces and split tabs. It is Mac Apple Silicon only, closed source, 500 free agent credits a month, and three days old." },
  { slug: "nsa-encryption-warning-browsers", kind: "industry", date: "2026-12-04", browsers: ["firefox", "google-chrome", "safari"],
    title: "The NSA wants faster encryption upgrades, and AI research is why",
    short: "NSA urges faster encryption upgrades",
    description: "Anthropic's lattice papers on November 30, then an NSA and CISA call to accelerate post-quantum cryptography two days later. The research doesn't break anything in use. What it means for Chrome, Firefox and Safari." },
  { slug: "opera-browser-connector", kind: "release", date: "2026-12-04", browsers: ["opera", "opera-gx"],
    title: "Opera lets ChatGPT and Claude drive your tabs, with no extension in between",
    short: "Opera: ChatGPT and Claude can use your tabs",
    description: "Browser Connector links a ChatGPT or Claude account to Opera One and GX on December 2, 2026: the assistant lists and reads your tabs, takes screenshots and opens pages. History search and closing tabs stay off until you allow them." },
  { slug: "thundermail-paid-email", kind: "release", date: "2026-12-04", browsers: [],
    title: "Thunderbird is selling email now: Thundermail is $6 a month and invite-only until 2027",
    short: "Thundermail: $6 a month, 2027 launch",
    description: "Thundermail, formerly Thunderbird Pro, has its price: $6 a month billed annually for 30 GB of mail, 15 addresses and three domains. Full launch has slipped to 2027, and there's no end-to-end encrypted inbox." },
  { slug: "apple-emudhra-certificates-november-30", kind: "industry", date: "2026-11-29", browsers: ["safari", "orion", "duckduckgo"],
    title: "Some websites may stop opening in Safari on November 30: Apple drops trust in eMudhra certificates",
    short: "Safari drops eMudhra certificates Nov 30",
    description: "From November 30, 2026, Apple stops trusting eMudhra's emSign certificates after a key compromise. Sites that haven't replaced them will show certificate errors in Safari on Mac and iPhone. What's affected and what to do." },
  { slug: "blackberry-access-secure-browser", kind: "release", date: "2026-11-29", browsers: ["island"],
    title: "BlackBerry is back with a browser: Access Secure Browser for Windows",
    short: "BlackBerry launches a Windows browser",
    description: "BlackBerry released Access Secure Browser for Windows on November 20, 2026: a Chromium-based work browser managed through BlackBerry UEM, aimed at contractors and personal laptops. What it does and who it's for." },
  { slug: "firefox-161-nova", kind: "release", date: "2026-11-26", browsers: ["firefox", "waterfox", "librewolf", "zen-browser", "floorp"],
    title: "Firefox 161: the Nova redesign is here to stay, Proton comes back as a colour theme",
    short: "Firefox 161: Nova can't be turned off",
    description: "Firefox 161 (November 24, 2026) adds a Proton colour theme, per-site VPN rules and a fire button, while Mozilla locks the switch that turned the Nova redesign off. What changed, and the Firefox forks like Floorp and Waterfox that still offer the old look." },
  { slug: "arc-shutdown-december-22", kind: "industry", date: "2026-11-26", updated: "2026-12-23", browsers: ["arc", "dia", "zen-browser", "dew"],
    title: "Arc stops working on December 22: what to do before it's gone",
    short: "Arc shuts down December 22",
    description: "The Browser Company shuts Arc down on December 22, 2026. Mobile sync already ended on November 23. How to export your data, and which browsers replace Arc best." },
  { slug: "ios-browser-engines-eu", kind: "industry", date: "2026-11-26", browsers: ["firefox", "google-chrome", "safari", "vivaldi"],
    title: "Mozilla, Google and 55,000 EU businesses push Apple to allow real rival browsers on iPhone",
    short: "EU vs Apple on iPhone browser engines",
    description: "Every iPhone browser still runs on Apple's WebKit. A coalition led by Mozilla says Apple's EU rules make switching engines unworkable, Google's Chrome team agrees, and the European Commission is in talks with Apple." },
  { slug: "ladybird-alpha", kind: "release", date: "2026-11-24", browsers: ["ladybird"],
    title: "Ladybird alpha is out: the first new browser engine in years you can just install",
    short: "Ladybird alpha is out",
    description: "Ladybird released its first alpha on November 23, 2026 for macOS and Linux. What's in it, what isn't, whether you should use it yet, and what we changed on browserwall." },
  { slug: "helium-0-22", kind: "release", date: "2026-11-24", browsers: ["helium"],
    title: "Helium 0.22.3: pinned tabs shared across windows, Chromium 158 and uBlock Origin 1.77",
    short: "Helium 0.22.3: shared pinned tabs",
    description: "Helium's 0.22 updates rework pinned tabs (shared across windows, hibernated, drag to pin), move to Chromium 158, bump the built-in uBlock Origin to 1.77.0 and tighten canvas fingerprinting noise." },
];

export const news = (slug: string) => NEWS.find((n) => n.slug === slug)!;
export const newsFor = (browserId: string) => NEWS.filter((n) => n.browsers.includes(browserId));

/** "November 24, 2026" */
export const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export const newsLd = (site: URL | undefined, n: NewsPost) => ({
  "@type": "NewsArticle", headline: n.title, description: n.description, inLanguage: "en",
  datePublished: n.date, dateModified: n.updated ?? n.date,
  image: abs(site, `/og/news/${n.slug}.png`),
  mainEntityOfPage: abs(site, `/news/${n.slug}`), author: { "@id": `${abs(site, "/")}#org` }, publisher: { "@id": `${abs(site, "/")}#org` },
});
