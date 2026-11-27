/**
 * Build a static Next.js export and publish it to the repository's docs/ folder
 * (the same place the old CRA `npm run production` script wrote to). Fonts are
 * never read from docs/ or out/: their only source is public/fonts/<group>/.
 *
 *   npm run production
 *
 * Optional: NEXT_PUBLIC_BASE_PATH=/sub-path npm run production
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "out");
const DOCS_DIR = join(ROOT, "docs");

// Run Next's CLI directly with the current Node binary — no shell, so this works
// identically on Windows and POSIX without npm.cmd / cp workarounds.
const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");
const env = { ...process.env, STATIC_EXPORT: "1" };
const result = spawnSync(process.execPath, [nextBin, "build"], {
  cwd: ROOT,
  env,
  stdio: "inherit",
});
if (result.status !== 0) process.exit(result.status ?? 1);

if (!existsSync(OUT_DIR)) {
  console.error("Static export failed: out/ was not created.");
  process.exit(1);
}

// Publish a clean snapshot of the export. The old custom domain (CNAME) is
// deliberately removed along with everything else — this repo uses the
// default GitHub Pages domain only.
rmSync(DOCS_DIR, { recursive: true, force: true });

cpSync(OUT_DIR, DOCS_DIR, { recursive: true, force: true });
console.log(`Published static site to ${DOCS_DIR}`);
