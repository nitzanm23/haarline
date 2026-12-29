/**
 * HaarLine: build check.
 *
 * Runs after "vite build" (npm run build) and fails the build if dist/ is missing the page's
 * shell, the Hebrew page, brand assets, icons, sample photos, fonts, manifest or sitemap, or the
 * Python runtime the worker loads: Pyodide, the NumPy and OpenCV wheels, and runtime.json that
 * names them.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

/** @typedef {{ purpose?: string }} ManifestIcon */

// --- Static files ---
const required = [
  "index.html",
  "he/index.html",
  "manifest.webmanifest",
  "favicon.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "web-app-manifest-192x192.png",
  "web-app-manifest-512x512.png",
  "web-app-manifest-maskable-512x512.png",
  "og-image.jpg",
  "sitemap.xml",
  "brand/logo.svg",
  "brand/mark.svg",
  "brand/logo-dark.svg",
];
for (const file of required)
  assert.ok(existsSync(`dist/${file}`), `Missing build asset: ${file}`);

// --- Sample photos: a web copy and a thumbnail for each entry in src/samples.json ---
const samples = JSON.parse(readFileSync("src/samples.json", "utf8"));
for (const { id } of samples)
  for (const file of [`${id}.webp`, `${id}-thumb.webp`])
    assert.ok(
      existsSync(`dist/samples/${file}`),
      `Missing sample photo: ${file}`,
    );

// --- Python runtime ---
for (const file of [
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
])
  assert.ok(
    existsSync(`dist/python/pyodide/${file}`),
    `Missing Pyodide file: ${file}`,
  );
const runtime = JSON.parse(readFileSync("dist/python/runtime.json", "utf8"));
for (const name of ["numpy", "opencv"])
  assert.ok(
    existsSync(`dist/python/${runtime[name]}`),
    `The ${name} wheel is missing`,
  );

// --- Manifest and page head ---
const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
assert.ok(
  manifest.icons.some(
    (/** @type {ManifestIcon} */ icon) => icon.purpose === "maskable",
  ),
  "The manifest needs a maskable icon",
);
const html = readFileSync("dist/index.html", "utf8");
assert.ok(html.includes("og:image"), "index.html lost its social preview");
assert.ok(
  html.includes("manifest.webmanifest"),
  "index.html lost its manifest link",
);

// --- The Hebrew page: right to left, sharing the English page's scripts and styles ---
const hebrew = readFileSync("dist/he/index.html", "utf8");
assert.ok(
  /<html lang="he" dir="rtl">/.test(hebrew),
  "he/index.html is not a right to left Hebrew page",
);
const scriptOf = (/** @type {string} */ page) =>
  page.match(/<script type="module"[^>]*src="([^"]+)"/)?.[1];
assert.ok(
  scriptOf(html) && scriptOf(html) === scriptOf(hebrew),
  "The Hebrew page does not load the built script",
);
assert.ok(
  !/\sdata-i18n(-attr)?="/.test(html + hebrew),
  "A page still carries its translation markers",
);

// --- Scripts: the worker is its own file and carries the package's Python ---
const assets = readdirSync("dist/assets");
const worker = assets.find((file) => /^worker-.*\.js$/.test(file));
assert.ok(worker, "The Python worker is missing from the build");
const workerCode = readFileSync(`dist/assets/${worker}`, "utf8");
assert.ok(
  workerCode.includes("def apply_effect"),
  "The worker does not carry haarline",
);
assert.ok(
  workerCode.includes("def detect_faces"),
  "The worker does not carry detect.py",
);

// --- Fonts ---
for (const font of [
  "schibsted-grotesk-latin-wght",
  "jetbrains-mono-latin-wght",
  "ibm-plex-sans-hebrew-hebrew-400",
])
  assert.ok(
    assets.some((file) => file.startsWith(font) && file.endsWith(".woff2")),
    `Missing font: ${font}`,
  );

console.log(
  "Build verified: page, assets, samples, Python runtime, and fonts are all there.",
);
