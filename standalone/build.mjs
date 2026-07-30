/**
 * Builds the world into ONE self-contained HTML file.
 *
 * The hosted artifact runs under a strict CSP that blocks every external
 * request — no CDN, no font host, no chunk fetches. So everything has to be in
 * the file: the JavaScript bundled to a single script, the Tailwind output
 * inlined, and the webfonts embedded as base64 data URIs.
 *
 *   node standalone/build.mjs
 *
 * Output: standalone/dist/twinwaves-standalone.html
 */

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const dist = join(here, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

/* ── 1. JavaScript ────────────────────────────────────────────────────────── */

console.log('bundling javascript…');
const jsResult = await build({
  entryPoints: [join(here, 'entry.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  platform: 'browser',
  jsx: 'automatic',
  tsconfig: join(root, 'tsconfig.json'),
  // The only framework dependency in the component tree.
  alias: { 'next/dynamic': join(here, 'next-dynamic-shim.tsx') },
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
  write: false,
  logLevel: 'warning',
});

const js = jsResult.outputFiles[0].text;
console.log(`  javascript: ${(js.length / 1024).toFixed(0)} KB`);

/* ── 2. Tailwind ──────────────────────────────────────────────────────────── */

console.log('compiling tailwind…');
const cssPath = join(dist, 'tailwind.css');
execFileSync(
  'npx',
  ['@tailwindcss/cli', '-i', join(root, 'app/globals.css'), '-o', cssPath, '--minify'],
  { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
);
const tailwind = readFileSync(cssPath, 'utf8');
console.log(`  tailwind: ${(tailwind.length / 1024).toFixed(0)} KB`);

/* ── 3. Fonts, embedded ───────────────────────────────────────────────────── */

/**
 * Only the subsets the world actually renders are worth 1.3x their weight in
 * base64. Latin covers the UI and the Bebas neon; Malayalam covers the signs
 * and headings. Vietnamese, Cyrillic and Greek never appear.
 */
const KEEP_SUBSET = /latin|malayalam/i;

console.log('embedding fonts…');
let fontCss = readFileSync(join(root, 'public/fonts.css'), 'utf8');

// Google's stylesheet labels each @font-face block with a /* subset */ comment.
const blocks = fontCss.split(/(?=\/\*\s*[a-z-]+\s*\*\/)/i);
const kept = blocks.filter((block) => {
  if (!block.includes('@font-face')) return false;
  const label = block.match(/\/\*\s*([a-z-]+)\s*\*\//i)?.[1] ?? '';
  // Drop latin-ext too: it only adds accented glyphs this site never shows.
  if (/latin-ext/i.test(label)) return false;
  return KEEP_SUBSET.test(label);
});

let embedded = kept.join('\n');
let fontBytes = 0;
// public/fonts.css addresses the files relatively (`fonts/x.woff2`) so that the
// stylesheet keeps working under a basePath; resolve against public/.
const urlPattern = /url\((\/?fonts\/[^)]+\.woff2)\)/g;
const matches = [...embedded.matchAll(urlPattern)];
if (matches.length === 0) {
  throw new Error('No font URLs matched — the stylesheet format changed.');
}
for (const [full, urlPath] of matches) {
  const data = readFileSync(join(root, 'public', urlPath.replace(/^\//, '')));
  fontBytes += data.length;
  embedded = embedded.replace(full, `url(data:font/woff2;base64,${data.toString('base64')})`);
}
console.log(
  `  fonts: ${kept.length} faces, ${(fontBytes / 1024).toFixed(0)} KB raw → ` +
    `${(embedded.length / 1024).toFixed(0)} KB embedded`,
);

/* ── 4. Assemble ──────────────────────────────────────────────────────────── */

// The host wraps this in <!doctype html><head>…</head><body>, so the file
// contains page content only.
const html = `<title>TwinWaves: The Digital Frontier</title>

<style>
${embedded}
</style>

<style>
${tailwind}
</style>

<style>
  /* The world owns the viewport; nothing behind it may scroll or bounce. */
  html, body { height: 100%; margin: 0; background: #070a14; overflow: hidden; overscroll-behavior: none; }
  #root { height: 100%; }

  /* Shown until the bundle boots — the same wording the loader uses, so the
     handover between the two is invisible. */
  #boot {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #070a14;
    color: #3d5a78;
    font-family: "Space Grotesk", ui-sans-serif, system-ui, sans-serif;
    font-size: 11px;
    letter-spacing: 0.34em;
    text-transform: uppercase;
  }
  #boot[hidden] { display: none; }
</style>

<div id="boot">Entering The Digital Frontier</div>
<div id="root"></div>

<script>
${js}
</script>

<script>
  // The bundle mounts synchronously, so by the time this runs the world's own
  // loading screen is already painted underneath.
  document.getElementById('boot')?.setAttribute('hidden', '');
</script>
`;

const outPath = join(dist, 'twinwaves-standalone.html');
writeFileSync(outPath, html);
rmSync(cssPath, { force: true });

console.log(`\n→ ${outPath}`);
console.log(`  total: ${(html.length / 1024 / 1024).toFixed(2)} MB`);
