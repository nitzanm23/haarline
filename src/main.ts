/**
 * HaarLine: the entry point.
 *
 * Loads the fonts and styles, starts the Python worker, and hands both to the studio in app.ts.
 */

import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/studio.css";

import { startApp } from "./app";
import { PythonClient } from "./python/client";
import { loadPhoto } from "./studio/photo";

startApp({
  doc: document,
  python: new PythonClient(
    new Worker(new URL("./python/worker.ts", import.meta.url), {
      type: "module",
    }),
  ),
  loadPhoto,
  fetchBlob: async (url) => (await fetch(url)).blob(),
  base: import.meta.env.BASE_URL,
  reduceMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
});
