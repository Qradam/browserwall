# Subdomains

One Astro build and one Worker serve every subdomain. Pages for a subdomain are built under a
path prefix and the Worker rewrites incoming requests onto that prefix, so each host gets clean
URLs (`/wall`, not `/mobile/wall`) and its own canonical origin.

| Host | Built from | Prefix | Origin constant |
| --- | --- | --- | --- |
| `browserwall.org` | `src/pages/**` | – | `SITE_URL` / `src/lib/seo.ts` |
| `mobile.browserwall.org` | `src/pages/mobile/**` | `/mobile` | `MOBILE_ORIGIN` in `src/lib/mobile.ts` |
| `email.browserwall.org` (planned) | `src/pages/email/**` | `/email` | add to `src/lib/…` |

## How the Worker routes

`worker/index.js`:

- **On a subdomain host** it fetches `/mobile<path>` from the static assets, with `Accept: text/markdown`
  negotiation applied after the rewrite, and a missing page returns the section's own 404.
  Requests that already contain the prefix (`/mobile/wall`) get a 301 to the clean URL (`/wall`).
- **On the apex host** any `/mobile/*` request is a 301 to the subdomain, so the build path never
  becomes a second public copy of a page.
- `.txt` and `.xml` go through the Worker (see `run_worker_first` in `wrangler.jsonc`) because
  `robots.txt`, `sitemap.xml` and `llms.txt` differ per host. Images, fonts, `/_astro/*` and
  `/logos/*` skip it.

Each section exports its own `robots.txt` (`src/pages/mobile/robots.txt.ts`), `sitemap.xml`
(`src/pages/mobile/sitemap.xml.ts`, only that host's URLs) and `llms.txt`. Canonical URLs, `og:url`,
JSON-LD and the Markdown copies all use the section's origin.

## Deploying a new subdomain

1. In the Cloudflare dashboard, open the `browserwall` Worker → **Settings → Domains & Routes → Add
   custom domain** and enter `mobile.browserwall.org`. Cloudflare creates the DNS record for the zone.
2. Deploy the Worker (the repository build, `npm run build`). Nothing else changes: the same Worker
   answers both hosts.
3. Check `https://mobile.browserwall.org/`, `/robots.txt`, `/sitemap.xml` and one browser profile.
4. Submit `https://mobile.browserwall.org/sitemap.xml` in Search Console / Bing.

`worker/index.js` keys off the exact hostname (`MOBILE_HOST`). Adding `email.browserwall.org` means a
second hostname constant, a prefix rewrite, and `src/pages/email/**`.

## Local testing

`astro dev` serves everything on one host, so `/mobile/…` is prefixed (the `mlink()` helper switches
on `import.meta.env.DEV`). Production builds use root-relative links that only resolve correctly on
the subdomain, so check those with the Worker rather than the dev server:

```bash
npm run build
npm run verify:worker   # rewrites, 301s, Markdown negotiation, mobile 404
npm run verify          # Playwright: wall, filters, no overflow at 360px
```
