/**
 * HaarLine: the language the page runs in.
 *
 * The English page is at / and the Hebrew page at /he/, both built from index.html. A page's
 * language is its <html lang>, and main.ts picks the matching messages with useLanguage before
 * the studio starts. Following the language link in the masthead stores the choice, and the
 * small script in the English page's head reads it on the next visit. With no choice stored, that
 * script follows the browser's first language.
 */

import { MESSAGES, type Lang, type Messages } from "./messages";

export type { Lang, Messages };

/** Where the language picked in the masthead is kept. The script in index.html reads it too. */
export const LANG_KEY = "haarline:lang:v1";

let current: Messages = MESSAGES.en;

/** The messages for the language the page runs in. */
export const t = (): Messages => current;

/** Switches the messages t() returns. */
export function useLanguage(lang: Lang): void {
  current = MESSAGES[lang];
}

/** The language a page is written in, read from its <html lang>. */
export const pageLang = (doc: Document): Lang =>
  doc.documentElement.lang === "he" ? "he" : "en";

/** The browser's localStorage, or null where reading it throws (storage blocked). */
export function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Remembers the language of any language link the visitor follows. */
export function rememberLanguagePicks(
  doc: Document,
  storage: Pick<Storage, "setItem"> | null,
): void {
  doc.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      "a[data-lang]",
    );
    const lang = link?.dataset.lang;
    if (lang !== "en" && lang !== "he") return;
    try {
      storage?.setItem(LANG_KEY, lang);
    } catch {
      // Storage can be blocked. The link still opens the page in that language.
    }
  });
}
