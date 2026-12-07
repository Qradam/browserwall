// After the build: give mobile.browserwall.org a real index page.
// Astro's `build.format: "file"` writes src/pages/mobile/index.astro to dist/mobile.html, but the subdomain
// serves it at "/" (worker/index.js fetches /mobile/), so the file has to be dist/mobile/index.html.
import { existsSync, renameSync } from "node:fs";

for (const [from, to] of [["dist/mobile.html", "dist/mobile/index.html"], ["dist/mobile.md", "dist/mobile/index.md"]]) {
  if (existsSync(from)) renameSync(from, to);
}
console.log("postbuild: mobile index in place");
