// Mail clients for the email.browserwall.org beta. Local-only for now: the /email routes are
// generated in dev and skipped in production builds (see src/pages/email/[...path].astro).
import raw from "./mail-clients.json";
import logoMap from "./mail-logos.json";

export type MailPlatform = "android" | "ios" | "desktop" | "linux" | "web" | "self-hosted";
export type MailTag = "privacy" | "open-source" | "encryption" | "extensions" | "imap" | "ad-funded"
  | "mainstream" | "webmail" | "chat-over-email" | "preinstalled" | "self-hosted" | "ai" | "team" | "paid" | "regional";
export type MailAxis = "privacy" | "experience" | "customisation" | "lightness" | "minimalism";

export interface MailScores { privacy: number; experience: number; customisation: number; lightness: number; minimalism: number; lowConfidence?: boolean }
export interface MailClient {
  id: string;
  name: string;
  vendor: string;
  platforms: MailPlatform[];
  status: "active" | "maintenance" | "discontinued";
  openSource: boolean;
  license: string | null;
  description: string;
  tags: MailTag[];
  links: Record<string, string | null>;
  price: { model: "freemium" | "paid"; note: string } | null;
  scores: MailScores;
  pgp: "built-in" | "plugin" | "none";
  note: string | null;
  sources: string[];
}

export const mailClients = raw as MailClient[];

/** Logo files fetched by scripts/fetch-mail-logos.mjs; null means the card falls back to initials. */
export const mailLogos = logoMap as Record<string, { file: string; source: string } | undefined>;
export const logoOf = (c: MailClient): string | null => mailLogos[c.id]?.file ?? null;

export const MAIL_PLATFORMS: Record<MailPlatform, { label: string; short: string }> = {
  android: { label: "Android", short: "Android" },
  ios: { label: "iPhone & iPad", short: "iOS" },
  desktop: { label: "Desktop", short: "Desktop" },
  linux: { label: "Linux", short: "Linux" },
  web: { label: "Web", short: "Web" },
  "self-hosted": { label: "Self-hosted", short: "Self-hosted" },
};

export const MAIL_TAGS: Record<MailTag, string> = {
  privacy: "Privacy", "open-source": "Open source", encryption: "Encryption", extensions: "Add-ons",
  imap: "IMAP & POP", "ad-funded": "Ad-funded", mainstream: "Mainstream", webmail: "Webmail",
  "chat-over-email": "Chat over email", preinstalled: "Preinstalled", "self-hosted": "Self-hosted",
  ai: "AI assistant", team: "Team inbox", paid: "Paid", regional: "Regional",
};

export const MAIL_AXES: { key: MailAxis; label: string }[] = [
  { key: "privacy", label: "Privacy" },
  { key: "experience", label: "Out of the box" },
  { key: "customisation", label: "Customisation" },
  { key: "lightness", label: "Lightness" },
  { key: "minimalism", label: "Minimalism" },
];

export const PGP_LABEL: Record<MailClient["pgp"], string> = { "built-in": "Built-in OpenPGP", plugin: "OpenPGP via a plugin", none: "No OpenPGP" };

export const mailById = new Map(mailClients.map((c) => [c.id, c]));

/** 1-5 average across the five axes: one number for the wall. */
export const averageScore = (c: MailClient) => MAIL_AXES.reduce((sum, a) => sum + c.scores[a.key], 0) / MAIL_AXES.length;

export const ranked = (list: MailClient[] = mailClients) => [...list].sort((a, b) => averageScore(b) - averageScore(a) || a.name.localeCompare(b.name));

export const initials = (name: string) =>
  name.replace(/[^A-Za-z0-9 ]/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
