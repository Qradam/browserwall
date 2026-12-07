// The mobile quiz: platform, importance sliders, must-haves and dealbreakers -> a ranked shortlist.
// Pure functions so the page can re-rank live in the browser and Node can sanity-check it.
// Same scoring philosophy as the desktop quiz: weighted editorial scores, then hard filters.
import type { MobileBrowser, Platform } from "../data/mobile";
import { storesOf, STORES } from "../data/mobile";

export type Priority = "privacy" | "experience" | "customisation" | "lightness" | "minimalism";

export const PRIORITIES: { id: Priority; label: string; help: string }[] = [
  { id: "privacy", label: "Privacy", help: "Blocks trackers by default and has an owner that doesn't make money from your data." },
  { id: "experience", label: "Works out of the box", help: "Polished, stable, and sites just work without changing settings." },
  { id: "customisation", label: "Customisation", help: "Add-ons, themes, deep settings and a tab bar you can rearrange." },
  { id: "lightness", label: "Light on the phone", help: "Small download and low memory use: matters on older or cheaper phones." },
  { id: "minimalism", label: "Minimal interface", help: "No news feed, wallet, VPN upsell or AI sidebar you didn't ask for." },
];

export const IMPORTANCE = ["Don't care", "A little", "Somewhat", "A lot", "Top priority"] as const;
const IMP_W = [0, 0.3, 0.8, 2, 4]; // steep, so "top priority" really leads

export const MUSTS = [
  { id: "extensions", label: "Runs add-ons", test: (b: QuizBrowser) => b.extensions === "full" },
  { id: "ad-blocking", label: "Blocks ads", test: (b: QuizBrowser) => b.adblock !== "none" },
  { id: "sync", label: "Syncs with my desktop", test: (b: QuizBrowser) => b.sync !== "no" },
  { id: "open-source", label: "Open source", test: (b: QuizBrowser) => b.openSource },
  { id: "no-google", label: "No Google services", test: (b: QuizBrowser) => b.tags.includes("de-googled") },
  { id: "tor", label: "Tor network", test: (b: QuizBrowser) => b.tags.includes("tor") },
  { id: "low-data", label: "Saves mobile data", test: (b: QuizBrowser) => b.tags.includes("low-data") },
] as const;

export const AVOIDS = [
  { id: "ai", label: "AI built in", test: (b: QuizBrowser) => b.tags.includes("ai") },
  { id: "ads", label: "Ad-funded or proxy owner", test: (b: QuizBrowser) => b.privacy <= 2 },
  { id: "closed", label: "Closed source", test: (b: QuizBrowser) => !b.openSource },
  { id: "manual", label: "Only a manual APK", test: (b: QuizBrowser) => b.storeIds.length === 0 || (b.storeIds.length === 1 && b.storeIds[0] === "direct") },
] as const;

/** The browser fields the quiz needs, embedded in the page for client-side ranking. */
export interface QuizBrowser {
  id: string;
  name: string;
  platforms: Platform[];
  scores: Record<Priority, number>;
  tags: string[];
  extensions: "full" | "limited" | "none";
  sync: "yes" | "partial" | "no";
  adblock: "built-in" | "extension" | "none";
  openSource: boolean;
  privacy: number;
  storeIds: string[];
  stores: { label: string; url: string }[];
  logo: string | null;
  description: string;
  lowConfidence: boolean;
  price: string | null;
  note: string | null;
  rank: number;
}

export function toQuizBrowser(b: MobileBrowser, rank = 0): QuizBrowser {
  return {
    id: b.id, name: b.name, platforms: b.platforms,
    scores: { privacy: b.scores.privacy, experience: b.scores.experience, customisation: b.scores.customisation, lightness: b.scores.lightness, minimalism: b.scores.minimalism },
    tags: b.tags, extensions: b.extensions, sync: b.sync, adblock: b.adblock, openSource: b.openSource,
    privacy: b.scores.privacy,
    storeIds: storesOf(b),
    stores: storesOf(b).map((s) => ({ label: STORES[s].short, url: b.stores[s]! })),
    logo: b.logo, description: b.description, lowConfidence: !!b.scores.lowConfidence,
    price: b.price?.note ?? null, note: b.note, rank,
  };
}

export interface QuizState {
  platform: Platform;
  w: Record<Priority, number>;
  must: string[];
  avoid: string[];
}

export const defaultState = (): QuizState => ({
  platform: "android",
  w: { privacy: 2, experience: 2, customisation: 1, lightness: 1, minimalism: 2 },
  must: [],
  avoid: [],
});

/** "android.22112.extensions,sync.ai" – short enough to share and read. */
export function encode(s: QuizState): string {
  const w = PRIORITIES.map((p) => s.w[p.id]).join("");
  return [s.platform, w, s.must.join(","), s.avoid.join(",")].filter((_, i) => i < 2 || _).join(".");
}

export function decode(str: string | null | undefined): QuizState {
  const d = defaultState();
  if (!str) return d;
  const [platform, w, must, avoid] = (str.startsWith("q=") ? str.slice(2) : str).split(".");
  if (platform === "android" || platform === "ios" || platform === "linux") d.platform = platform;
  if (/^[0-4]{5}$/.test(w ?? "")) PRIORITIES.forEach((p, i) => (d.w[p.id] = Number(w![i])));
  if (must) d.must = must.split(",").filter((x) => MUSTS.some((m) => m.id === x));
  if (avoid) d.avoid = avoid.split(",").filter((x) => AVOIDS.some((a) => a.id === x));
  return d;
}

/** Centred weighted score: an all-3s browser sits at 0, strong axes pull up, weak ones pull down. */
export function quizScore(b: QuizBrowser, s: QuizState): number {
  let total = 0;
  for (const p of PRIORITIES) total += (0.15 + IMP_W[s.w[p.id]]) * (b.scores[p.id] - 3);
  return total;
}

export function eligible(b: QuizBrowser, s: QuizState): boolean {
  if (!b.platforms.includes(s.platform)) return false;
  if (s.must.some((id) => !MUSTS.find((m) => m.id === id)!.test(b))) return false;
  if (s.avoid.some((id) => AVOIDS.find((a) => a.id === id)!.test(b))) return false;
  return true;
}

/** Why the browser matched: the strongest axes for the weights you set, plus the must-haves it meets. */
export function reasons(b: QuizBrowser, s: QuizState): string[] {
  const out: string[] = [];
  const axes = PRIORITIES
    .map((p) => ({ p, weighted: (0.15 + IMP_W[s.w[p.id]]) * b.scores[p.id], score: b.scores[p.id] }))
    .filter((x) => s.w[x.p.id] >= 2 && x.score >= 4)
    .sort((a, z) => z.weighted - a.weighted)
    .slice(0, 2);
  for (const a of axes) out.push(`${a.p.label.toLowerCase()} ${a.score}/5`);
  for (const id of s.must) {
    const m = MUSTS.find((x) => x.id === id)!;
    if (m.test(b) && !out.some((o) => o.includes(m.label.toLowerCase()))) out.push(m.label.toLowerCase());
  }
  if (!out.length) out.push(`privacy ${b.scores.privacy}/5`, `experience ${b.scores.experience}/5`);
  return out;
}

/** 0-100, the weighted average of the axes you care about (all 3/5 scores land at 50%). */
export function matchPct(b: QuizBrowser, s: QuizState): number {
  let num = 0, den = 0;
  for (const p of PRIORITIES) {
    const w = 0.15 + IMP_W[s.w[p.id]];
    num += w * (b.scores[p.id] - 1);
    den += w * 4;
  }
  return den ? Math.round((num / den) * 100) : 0;
}

/** The axis that leads the ranking, when you said it matters and the browser is good at it. */
export function topPriority(b: QuizBrowser, s: QuizState): string | null {
  const best = PRIORITIES
    .map((p) => ({ p, weighted: (0.15 + IMP_W[s.w[p.id]]) * b.scores[p.id], score: b.scores[p.id], w: s.w[p.id] }))
    .filter((x) => x.w >= 2 && x.score >= 4)
    .sort((a, z) => z.weighted - a.weighted);
  return best.length ? best[0].p.label : null;
}

export function rankQuiz(list: QuizBrowser[], s: QuizState): QuizBrowser[] {
  return list
    .filter((b) => eligible(b, s))
    .map((b) => ({ b, score: quizScore(b, s) }))
    .sort((x, z) => z.score - x.score || x.b.rank - z.b.rank)
    .map((x) => x.b);
}
