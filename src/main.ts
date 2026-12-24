/**
 * HaarLine: the entry point.
 *
 * Loads the fonts and styles, picks the messages for the page's language, starts the Python
 * worker, and hands it to the studio in app.ts. Also starts the Menu button on narrow screens
 * (menu.ts) and remembers a language picked in the masthead (i18n/index.ts).
 *
 * IBM Plex Sans Hebrew carries only the Hebrew letters, after Schibsted Grotesk in the font stack.
 * Its files load only on a page that shows Hebrew.
 */

import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/ibm-plex-sans-hebrew/hebrew-400.css";
import "@fontsource/ibm-plex-sans-hebrew/hebrew-600.css";
import "@fontsource/ibm-plex-sans-hebrew/hebrew-700.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/studio.css";

import { startApp } from "./app";
import {
  browserStorage,
  pageLang,
  rememberLanguagePicks,
  useLanguage,
} from "./i18n";
import { startMenu } from "./menu";
import { PythonClient } from "./python/client";
import { loadPhoto } from "./studio/photo";

useLanguage(pageLang(document));
rememberLanguagePicks(document, browserStorage());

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

const masthead = document.querySelector<HTMLElement>(".masthead");
if (masthead) startMenu(masthead, "(max-width: 790px)");
