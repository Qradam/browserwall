// One Worker serves two sites:
//   browserwall.org        – the desktop wall (dist/*)
//   mobile.browserwall.org – the phone wall (dist/mobile/*), built under /mobile/* and served at the subdomain root
// Both answer "Accept: text/markdown" with the page's Markdown copy (scripts/markdown.mjs).
// Logos, fonts, images and /_astro/ files skip the Worker (wrangler.jsonc).
const MOBILE_HOST = "mobile.browserwall.org";
const PREFIX = "/mobile";

const isPage = (method, pathname) => (method === "GET" || method === "HEAD") && !/\.[a-z0-9]+$/i.test(pathname);
const stripPrefix = (pathname) => {
  const p = pathname.slice(PREFIX.length);
  return p.startsWith("/") ? p : `/${p}`;
};

/** Serve assets at an (optionally rewritten) URL, with Markdown negotiation and a mobile-only 404 page. */
async function serve(request, env, url, { mobile = false } = {}) {
  const page = isPage(request.method, url.pathname);

  if (page && /\btext\/markdown\b/i.test(request.headers.get("Accept") ?? "")) {
    const path = url.pathname === "/" ? "/index" : url.pathname.replace(/\/+$/, "");
    const md = await env.ASSETS.fetch(new URL(`${path}.md`, url));
    if (md.ok) {
      const headers = new Headers(md.headers);
      headers.set("Content-Type", "text/markdown; charset=utf-8");
      headers.set("Vary", "Accept");
      headers.delete("X-Robots-Tag"); // this is the canonical URL, only in another format
      return new Response(request.method === "HEAD" ? null : md.body, { status: 200, headers });
    }
  }

  const res = await env.ASSETS.fetch(new Request(url, request));

  // A missing page on the subdomain gets the mobile 404, not the desktop one.
  if (mobile && page && res.status === 404) {
    const notFound = await env.ASSETS.fetch(new Request(new URL(`${PREFIX}/404`, url), request));
    if (notFound.ok) return new Response(notFound.body, { status: 404, headers: notFound.headers });
  }

  if (!page || !(res.headers.get("Content-Type") ?? "").startsWith("text/html")) return res;
  // HTML and Markdown share the URL, so caches must key on Accept.
  const out = new Response(res.body, res);
  out.headers.append("Vary", "Accept");
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === MOBILE_HOST) {
      // /mobile/* is the build location, not a public URL: keep one canonical URL per page.
      if (url.pathname === PREFIX || url.pathname.startsWith(`${PREFIX}/`)) {
        return Response.redirect(new URL(stripPrefix(url.pathname) + url.search, url), 301);
      }
      return serve(request, env, new URL(`${PREFIX}${url.pathname}${url.search}`, url), { mobile: true });
    }

    // The mobile pages exist on the main domain only so the Worker can fetch them; send visitors to the subdomain.
    if (url.pathname === PREFIX || url.pathname.startsWith(`${PREFIX}/`)) {
      return Response.redirect(new URL(stripPrefix(url.pathname) + url.search, `https://${MOBILE_HOST}`), 301);
    }

    return serve(request, env, url);
  },
};
