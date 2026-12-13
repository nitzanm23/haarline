/**
 * HaarLine: Vite config.
 *
 * DEPLOY_BASE sets the base path, such as /haarline/ on GitHub Pages. Pyodide is left out of
 * dependency pre-bundling, because it loads its WebAssembly files from public/python/ itself.
 */

import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env.DEPLOY_BASE || "/",
  optimizeDeps: { exclude: ["pyodide"] },
  worker: { format: "es" },
  build: {
    target: "es2022",
    sourcemap: false,
  },
  // Vitest reads this file too. Page tests opt into a simulated browser per file
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    restoreMocks: true,
    testTimeout: 60_000,
  },
});
