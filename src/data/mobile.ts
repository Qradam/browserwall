// Mobile browsers for mobile.browserwall.org: iOS, Android and Linux phones.
// Kept apart from src/data/browsers.json (desktop) on purpose: the score axes are shared, the facets aren't.
// iOS is special: the App Store only allows WebKit, so "engine" is mostly about Android and Linux phones.
import raw from "./mobile-browsers.json";
import logoMap from "./logos.json";
import mobileLogoMap from "./mobile-logos.json";

export type Platform = "android" | "ios" | "linux";
export type Engine = "blink" | "gecko" | "webkit" | "other";
export type Status = "active" | "maintenance" | "discontinued";
export type StoreId =
  | "preinstalled" | "app-store" | "play" | "f-droid" | "fdroid-repo" | "izzy" | "direct" | "amazon" | "galaxy" | "appgallery" | "grapheneos" | "accrescent"
  | "openstore" | "pureos" | "postmarketos" | "jolla" | "openrepos" | "flathub" | "debian";
export type Tag = "privacy" | "de-googled" | "ad-blocking" | "security-hardened" | "tor" | "extensions" | "sync" | "lightweight" | "low-data"
  | "minimal" | "ai" | "vpn" | "mainstream" | "regional" | "experimental" | "rip";

export interface Scores {
  privacy: number;
  experience: number;
  customisation: number;
  lightness: number;
  minimalism: number;
  lowConfidence?: boolean;
}

/** Raw shape in mobile-browsers.json. */
export interface RawMobileBrowser {
  id: string;
  name: string;
  platforms: Platform[];
  /** Engine per platform. iOS apps are always WebKit, so most entries only list Android/Linux here. */
  engines: Partial<Record<Platform, Engine>>;
  engineNote: string | null;
  basedOn: string | null;
  status: Status;
  openSource: boolean;
  description: string;
  tags: Tag[];
  /** Store id -> listing URL. Presence is the source of truth for "you can install it from here". */
  stores: Partial<Record<StoreId, string>>;
  /** null = free, no catch. */
  price: { model: "freemium" | "paid"; note: string } | null;
  scores: Scores;
  sync: "yes" | "partial" | "no";
  extensions: "full" | "limited" | "none";
  adblock: "built-in" | "extension" | "none";
  /** False for single-purpose browsers (Tor, one-tab Focus, no-JS Privacy Browser): they win niche lists, not "best overall". */
  dailyDriver?: boolean;
  website: string | null;
  repo: string | null;
  /** Desktop browser id whose logo to reuse (src/data/logos.json); null = monogram. */
  logo: string | null;
  note: string | null;
  scoreWhy: string | null;
  sources: string[];
}

export interface MobileBrowser extends Omit<RawMobileBrowser, "logo"> {
  logo: string | null;
  /** Position in the editorial wall order (0 = first). */
  rank: number;
}

export const PLATFORMS: Record<Platform, { label: string; short: string; icon: string; note: string }> = {
  android: {
    label: "Android",
    short: "Android",
    icon: "AndroidIcon",
    note: "Any engine is allowed, so Android gets real Gecko and Chromium forks, extension support and stores beyond Google Play.",
  },
  ios: {
    label: "iOS & iPadOS",
    short: "iOS",
    icon: "Apple01Icon",
    note: "Apple's App Store rules force every browser onto WebKit, including Chrome and Firefox. The differences are the interface, privacy defaults, sync and content blockers, not the rendering engine.",
  },
  linux: {
    label: "Linux phones",
    short: "Linux",
    icon: "TerminalIcon",
    note: "Purism's PureOS, postmarketOS, Ubuntu Touch, Sailfish OS and Debian/Mobian ship browsers through their own package managers and stores.",
  },
};

export const ENGINES: Record<Engine, string> = {
  blink: "Blink",
  gecko: "Gecko",
  webkit: "WebKit",
  other: "Own engine",
};

export const STORES: Record<StoreId, { label: string; short: string; platform: Platform | "any"; home: string | null; blurb: string; install: string }> = {
  preinstalled: { label: "Preinstalled", short: "Preinstalled", platform: "any", home: null, install: "it is already on the phone when you unbox it", blurb: "The browser was on the phone already: Safari on iOS, Chrome or the manufacturer's own browser on most Android phones, Vanadium on GrapheneOS, and the system browsers of PureOS, Plasma Mobile, Ubuntu Touch and Sailfish OS. Updates come with system updates or the manufacturer's store." },
  "app-store": { label: "App Store", short: "App Store", platform: "ios", home: "https://www.apple.com/app-store/", install: "Apple's only way to install an iOS browser", blurb: "The only store on iPhone and iPad. Every browser here runs on WebKit, so the App Store is where you choose an interface, privacy defaults and sync." },
  play: { label: "Google Play", short: "Play", platform: "android", home: "https://play.google.com/store/apps", install: "the default store on most Android phones", blurb: "The default store on nearly every Android phone. Mainstream browsers and the open-source ones that also publish signed releases live here." },
  "f-droid": { label: "F-Droid", short: "F-Droid", platform: "android", home: "https://f-droid.org", install: "a free-software catalogue built from source", blurb: "A free-software catalogue that builds every app from source. Browsers here are de-googled, but they can lag weeks behind upstream security fixes." },
  "fdroid-repo": { label: "Own F-Droid repo", short: "F-Droid repo", platform: "android", home: null, install: "a repository you add to the F-Droid client", blurb: "Projects that refuse F-Droid's main repository ship their own instead. You add the repository URL to the F-Droid client once, then install and update from it." },
  izzy: { label: "IzzyOnDroid", short: "IzzyOnDroid", platform: "android", home: "https://apt.izzysoft.de/fdroid/", install: "an extra repo you add to the F-Droid client", blurb: "A community repository you add to the F-Droid app. It hosts newer, faster-moving builds of apps that are too rough for F-Droid itself." },
  direct: { label: "Direct APK", short: "APK", platform: "android", home: null, install: "a signed APK from the project, updated by hand", blurb: "APK downloads from the project's own site or GitHub. No store gatekeeping, but you check signatures and install updates yourself." },
  amazon: { label: "Amazon Appstore", short: "Amazon", platform: "android", home: "https://www.amazon.com/appstore", install: "Amazon's store, common on Fire tablets", blurb: "Amazon's Android store, preinstalled on Fire tablets. Mostly mainstream apps, usually older versions." },
  galaxy: { label: "Galaxy Store", short: "Galaxy", platform: "android", home: "https://www.samsung.com/apps/galaxy-store/", install: "Samsung's store on Galaxy phones", blurb: "Samsung's own store on Galaxy phones. Some Samsung apps and Samsung Browser updates arrive here first." },
  appgallery: { label: "AppGallery", short: "AppGallery", platform: "android", home: "https://appgallery.huawei.com", install: "Huawei's store, no Google services", blurb: "Huawei's store on phones without Google Play services. The catalogue is smaller and browser updates vary by region." },
  grapheneos: { label: "GrapheneOS repository", short: "GrapheneOS", platform: "android", home: "https://grapheneos.org/usage", install: "the app repository on GrapheneOS", blurb: "GrapheneOS ships its own repository for Vanadium and its apps. Browsers here are hardened Chromium builds tuned for that OS, with no build for other ROMs." },
  accrescent: { label: "Accrescent", short: "Accrescent", platform: "android", home: "https://accrescent.app", install: "a small, curated Android store", blurb: "A small store that verifies developers and signs its own installs. Its catalogue is tiny but vetted." },
  openstore: { label: "OpenStore", short: "OpenStore", platform: "linux", home: "https://open-store.io", install: "the store on Ubuntu Touch", blurb: "The community store for Ubuntu Touch. Applications are packaged by volunteers, and browsers are thin clients over the system's QtWebEngine." },
  pureos: { label: "PureOS Store", short: "PureOS", platform: "linux", home: "https://puri.sm/pureos/", install: "the store on Purism's Librem 5", blurb: "Purism's store on the Librem 5. It ships only free-software packages that pass Purism's own review." },
  postmarketos: { label: "postmarketOS (Nura)", short: "postmarketOS", platform: "linux", home: "https://nura.eco", install: "Alpine packages through apk", blurb: "postmarketOS, renamed Nura in 2026, reuses Alpine Linux packages: browsers come from apk, at the versions a small Linux desktop gets." },
  jolla: { label: "Jolla Store", short: "Jolla", platform: "linux", home: "https://jolla.com", install: "the store on Sailfish OS", blurb: "The official store on Sailfish OS, curated by Jolla. The system browser is part of the OS rather than the store." },
  openrepos: { label: "OpenRepos", short: "OpenRepos", platform: "linux", home: "https://openrepos.net", install: "the community repo on Sailfish OS", blurb: "Sailfish's community repository. It carries the experimental builds and ports that Jolla's own store doesn't." },
  flathub: { label: "Flathub", short: "Flathub", platform: "linux", home: "https://flathub.org", install: "Flatpak, usable on most Linux phones", blurb: "Flatpak apps run on most mobile Linux distributions. Convenient and up to date, at the cost of disk space and sandbox quirks on small screens." },
  debian: { label: "Debian / Mobian", short: "Debian", platform: "linux", home: "https://mobian-project.org", install: "apt on Mobian and other Debian ports", blurb: "Plain Debian packages on Mobian and similar ports. Browsers arrive with the rest of the distribution's updates." },
};

export const STORE_ORDER: StoreId[] = ["preinstalled", "app-store", "play", "f-droid", "fdroid-repo", "direct", "accrescent", "izzy", "grapheneos", "galaxy", "amazon", "appgallery", "openstore", "pureos", "postmarketos", "debian", "flathub", "jolla", "openrepos"];

export const TAGS: Record<Tag, { label: string; icon: string; hint: string }> = {
  privacy: { label: "Privacy", icon: "Shield01Icon", hint: "Tracker blocking and defaults built for privacy" },
  "de-googled": { label: "De-googled", icon: "EyeOffIcon", hint: "No Google services, no Google telemetry" },
  "ad-blocking": { label: "Ad blocking", icon: "ZapIcon", hint: "Blocks ads and trackers out of the box" },
  "security-hardened": { label: "Security-branded", icon: "Shield01Icon", hint: "Sold by an antivirus or security company" },
  tor: { label: "Tor", icon: "Globe02Icon", hint: "Routes traffic over the Tor network" },
  extensions: { label: "Extensions", icon: "PuzzleIcon", hint: "Can install add-ons on Android" },
  sync: { label: "Sync", icon: "RefreshIcon", hint: "Syncs tabs, bookmarks and passwords with a desktop browser" },
  lightweight: { label: "Lightweight", icon: "FeatherIcon", hint: "Small download, low memory use" },
  "low-data": { label: "Data saving", icon: "BatteryLowIcon", hint: "Compresses pages or blocks heavy assets to save data" },
  minimal: { label: "Minimal", icon: "MinusSignIcon", hint: "Few built-ins, quiet interface" },
  ai: { label: "AI", icon: "SparklesIcon", hint: "Built-in AI assistant or agent" },
  vpn: { label: "VPN", icon: "ShieldEnergyIcon", hint: "Bundled VPN or proxy" },
  mainstream: { label: "Mainstream", icon: "Globe02Icon", hint: "Widely used, well tested on most sites" },
  regional: { label: "Regional", icon: "Globe02Icon", hint: "Popular in a specific market" },
  experimental: { label: "Experimental", icon: "Alert02Icon", hint: "Early or unstable" },
  rip: { label: "RIP", icon: "SkullIcon", hint: "No longer maintained" },
};

const logos = logoMap as Record<string, { file: string }>;
/** Logos that only appear on the mobile wall (src/data/mobile-logos.json), keyed by mobile entry id. */
const mobileLogos = mobileLogoMap as Record<string, { file: string }>;
const all = (raw as unknown as RawMobileBrowser[]).map((b, rank) => ({
  ...b,
  logo: (b.logo ? logos[b.logo]?.file : null) ?? mobileLogos[b.id]?.file ?? null,
  rank,
})) as MobileBrowser[];

/** Editorial wall order: most-used first, then the niche, then the dead. */
export const mobileBrowsers = all;
export const mById = new Map(mobileBrowsers.map((b) => [b.id, b]));
export const isRecommended = (b: MobileBrowser) => b.status === "active";
/** A browser you could use as your only browser on that phone. */
export const isDailyDriver = (b: MobileBrowser) => b.dailyDriver !== false;

/** Stores an entry is in, in display order. */
export const storesOf = (b: MobileBrowser) => STORE_ORDER.filter((s) => b.stores[s]);
/** The engine that actually renders pages on a platform, iOS included. */
export const engineOf = (b: MobileBrowser, platform: Platform): Engine => b.engines[platform] ?? (platform === "ios" ? "webkit" : "other");

export const initials = (name: string) =>
  name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

/** One-line "what runs it" summary that stays honest about iOS. */
export function engineSummary(b: MobileBrowser): string {
  const parts: string[] = [];
  const android = b.platforms.includes("android") ? engineOf(b, "android") : null;
  const linux = b.platforms.includes("linux") ? engineOf(b, "linux") : null;
  if (android) parts.push(b.platforms.length > 1 ? `${ENGINES[android]} on Android` : ENGINES[android]);
  if (linux && linux !== android) parts.push(`${ENGINES[linux]} on Linux`);
  if (!parts.length) parts.push(ENGINES[engineOf(b, (b.platforms[0] ?? "ios") as Platform)]);
  if (b.platforms.includes("ios")) parts.push("WebKit on iOS");
  return b.engineNote ?? parts.join(" · ");
}
