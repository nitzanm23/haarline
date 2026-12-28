/**
 * HaarLine: Vite config.
 *
 * DEPLOY_BASE sets the base path, such as /haarline/ on GitHub Pages. Pyodide is left out of
 * dependency pre-bundling, because it loads its WebAssembly files from public/python/ itself.
 * The Hebrew page at /he/ is made from index.html by scripts/hebrew-page.ts.
 */

import { defineConfig } from "vitest/config";
import { hebrewPage } from "./scripts/hebrew-page.ts";
import { PAGE_HE } from "./src/i18n/page-he.ts";

export default defineConfig({
  base: process.env.DEPLOY_BASE || "/",
  optimizeDeps: { exclude: ["pyodide"] },
  worker: { format: "es" },
  plugins: [hebrewPage(PAGE_HE)],
  build: {
    target: "es2022",
    sourcemap: false,
  },
  // Vitest reads this file too. Page tests opt into a simulated browser per file.
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    restoreMocks: true,
    testTimeout: 60_000,
  },
});
