// "Phone browser personality" for the mobile quiz's shareable card: the same CardData contract the desktop
// personality feeds into src/scripts/card.ts, scored from the mobile answers instead of desktop ones.
import type { Browser } from "../data/browsers";
import type { Archetype, CardData } from "./personality";
import type { Result } from "./quiz";
import { PLATFORMS } from "../data/mobile";
import { PLATFORM_MARK } from "./os-marks";
import { PRIORITIES, IMPORTANCE, MUSTS, AVOIDS, matchPct, reasons, encode, type QuizBrowser, type QuizState } from "./mobile-quiz";

type Scorer = (s: QuizState, top: QuizBrowser | null) => number;
const at = (v: number, hi: number, mid: number) => (v === 4 ? hi : v === 3 ? mid : 0);
const has = (_s: QuizState, list: string[], id: string) => (list.includes(id) ? 1 : 0);

const ARCHETYPES: (Archetype & { score: Scorer })[] = [
  { id: "ghost", name: "The Ghost", emoji: "👻", colors: ["#0b0b1a", "#7c3aed", "#22d3ee"],
    roast: "Your phone knows which apps you open. Your browser knows nothing, and that is the point.",
    score: (s, top) => at(s.w.privacy, 6, 3) + has(s, s.avoid, "ads") * 2 + (top?.scores.privacy === 5 ? 2 : 0) },
  { id: "monk", name: "The Monk", emoji: "🧘", colors: ["#111111", "#e7e5e4", "#a8a29e"],
    roast: "Your new tab page is a blank screen and your browser has never suggested a news story. Peace.",
    score: (s) => at(s.w.minimalism, 6, 3) + has(s, s.avoid, "ai") * 2 },
  { id: "tinkerer", name: "The Tinkerer", emoji: "🧩", colors: ["#1a0614", "#f43f5e", "#facc15"],
    roast: "You installed an extension store on a phone. In 2026. Respect, but also: why.",
    score: (s, top) => at(s.w.customisation, 5, 2) + has(s, s.must, "extensions") * 3 + (top?.extensions === "full" ? 2 : 0) },
  { id: "miser", name: "The Data Miser", emoji: "📶", colors: ["#1a1206", "#f59e0b", "#fde68a"],
    roast: "Two bars of signal, one tab open, zero megabytes wasted on a video autoplay.",
    score: (s, top) => at(s.w.lightness, 5, 2) + has(s, s.must, "low-data") * 3 + (top?.tags.includes("low-data") ? 1 : 0) },
  { id: "justworks", name: "The Just-Works Enjoyer", emoji: "😌", colors: ["#0a0a14", "#60a5fa", "#fbbf24"],
    roast: "You want to tap an icon and read a page. Revolutionary.",
    score: (s) => (s.w.experience === 4 ? 5 : s.w.experience === 3 ? 3 : 0) },
  { id: "purist", name: "The Source Code Purist", emoji: "🧾", colors: ["#06121a", "#14b8a6", "#c4b5fd"],
    roast: "Open source, no Google, built from source. You have not read a line of it, and that's fine.",
    score: (s) => has(s, s.must, "open-source") * 3 + has(s, s.must, "no-google") * 3 + has(s, s.avoid, "closed") * 2 },
  { id: "onion", name: "The Onion Rider", emoji: "🧅", colors: ["#0d0a14", "#a855f7", "#22c55e"],
    roast: "Three hops away from the internet you actually wanted to read.",
    score: (s) => has(s, s.must, "tor") * 6 },
  { id: "copilot", name: "The Copilot", emoji: "🤖", colors: ["#04111f", "#3b82f6", "#f472b6"],
    roast: "You asked an assistant which browser to use. It answered. You complied.",
    score: (s, top) => (top?.tags.includes("ai") ? 5 : 0) - has(s, s.avoid, "ai") * 5 },
];

const BALANCED: Archetype = { id: "balanced", name: "The Perfectly Balanced", emoji: "⚖️", colors: ["#0d0d0d", "#fafafa", "#a1a1a1"],
  roast: "No strong opinions, no dealbreakers. Your phone browser just needs to open links." };
const NOTHING: Archetype = { id: "impossible", name: "The Impossible Standard", emoji: "💀", colors: ["#140505", "#f87171", "#fafafa"],
  roast: "Not one browser on this phone survived your requirements. You may have to write your own." };

const hash = (str: string) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Wall position stands in for popularity: top of the wall is the household name. */
const rarityOf = (b: QuizBrowser | undefined) => {
  if (!b) return { label: "Mythical", stars: 5 };
  if (b.rank < 5) return { label: "Household name", stars: 1 };
  if (b.rank < 12) return { label: "Uncommon", stars: 2 };
  return { label: "Rare", stars: 3 };
};

function asResult(b: QuizBrowser, s: QuizState): Result {
  // The card renderer only reads id, name and logo off the browser, so the phone entry stands in for it.
  return { browser: b as unknown as Browser, score: 0, match: matchPct(b, s), reasons: reasons(b, s), wanted: [] };
}

export function mPersonality(ranked: QuizBrowser[], s: QuizState, total: number, opts: { showOs?: boolean } = {}): CardData {
  const top = ranked[0] ?? null;
  const scored = ARCHETYPES.map((a) => ({ a, pts: a.score(s, top) }))
    .filter((x) => x.pts >= 3)
    .sort((x, y) => y.pts - x.pts);
  const archetype = !top ? NOTHING : scored[0]?.a ?? BALANCED;
  const rising = scored.find((x) => x.a !== archetype)?.a ?? null;
  const strip = ({ score: _s, ...a }: Archetype & { score?: Scorer }): Archetype => a;

  return {
    lang: "en",
    urlText: "mobile.browserwall.org/quiz",
    archetype: strip(archetype),
    rising: rising ? strip(rising) : null,
    top: top ? asResult(top, s) : null,
    runnersUp: ranked.slice(1, 3) as unknown as Browser[],
    ranked: ranked.slice(0, 9).map((b) => asResult(b, s)),
    priorities: PRIORITIES.filter((p) => s.w[p.id] >= 2)
      .map((p) => ({ label: p.label, level: IMPORTANCE[s.w[p.id]], value: s.w[p.id] }))
      .sort((a, z) => z.value - a.value),
    must: MUSTS.filter((m) => s.must.includes(m.id)).map((m) => m.label),
    nice: [],
    avoid: AVOIDS.filter((a) => s.avoid.includes(a.id)).map((a) => a.label),
    os: PLATFORMS[s.platform].label,
    osMark: opts.showOs === false ? null : PLATFORM_MARK[s.platform],
    ext: null,
    fit: ranked.length,
    total,
    rarity: rarityOf(top ?? undefined),
    seed: hash(encode(s)),
  };
}
