// Builds the stemcell UI as static files for the Stemcell plugin's WebView and
// zips them.  Usage: node scripts/build-plugin-ui.mjs <output.zip>
//
// - Copies the app to .plugin-ui/ without the web-only routes (checkout API,
//   purchase page, robots, sitemap) and builds it with `output: "export"`.
// - Downloads the Google Fonts into the build so the plugin works offline.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outZip = path.resolve(process.argv[2] || "stemcell-ui.zip");
const work = path.join(root, ".plugin-ui");

const SKIP = ["src/app/api", "src/app/purchase", "src/app/robots.ts", "src/app/sitemap.ts"].map((p) =>
  path.join(root, p)
);

fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work);
for (const f of ["src", "public", "package.json", "tsconfig.json", "postcss.config.mjs"]) {
  fs.cpSync(path.join(root, f), path.join(work, f), {
    recursive: true,
    filter: (src) => !SKIP.includes(src) && !path.basename(src).startsWith("._"),
  });
}
// Point the layout at local fonts (downloaded below) instead of Google.
const layoutPath = path.join(work, "src/app/layout.tsx");
let layout = fs.readFileSync(layoutPath, "utf8");
const cssUrl = layout.match(/https:\/\/fonts\.googleapis\.com\/css2\?[^"]+/)?.[0];
if (!cssUrl) throw new Error("font stylesheet link not found");
layout = layout
  .replace(/<link\s+rel="preconnect"[\s\S]*?\/>/g, "")
  .replace(/<link\s+href="https:\/\/fonts\.googleapis\.com[\s\S]*?\/>/, '<link href="/fonts/fonts.css" rel="stylesheet" />');
if (layout.includes("fonts.g")) throw new Error("couldn't replace the Google Fonts links");
fs.writeFileSync(layoutPath, layout);

fs.symlinkSync(path.join(root, "node_modules"), path.join(work, "node_modules"));
fs.writeFileSync(
  path.join(work, "next.config.mjs"),
  `export default { output: "export", images: { unoptimized: true }, eslint: { ignoreDuringBuilds: true } };\n`
);

execFileSync("npx", ["next", "build"], { cwd: work, stdio: "inherit" });
const out = path.join(work, "out");

// ---- fonts: Google Fonts → local files ----
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
let css = await (await fetch(cssUrl, { headers: { "User-Agent": UA } })).text();
fs.mkdirSync(path.join(out, "fonts"));
let n = 0;
for (const url of [...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g) || [])]) {
  const name = `f${n++}.woff2`;
  fs.writeFileSync(path.join(out, "fonts", name), Buffer.from(await (await fetch(url)).arrayBuffer()));
  css = css.split(url).join(`/fonts/${name}`);
}
if (!n) throw new Error("no font files downloaded");
fs.writeFileSync(path.join(out, "fonts", "fonts.css"), css);
if (fs.readFileSync(path.join(out, "index.html"), "utf8").includes("fonts.googleapis.com"))
  throw new Error("google fonts link still present");

fs.rmSync(outZip, { force: true });
execFileSync("zip", ["-qrX", outZip, "."], { cwd: out, env: { ...process.env, COPYFILE_DISABLE: "1" } });
console.log(`plugin UI → ${outZip} (${n} font files)`);
