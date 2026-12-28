/**
 * HaarLine: language tests.
 *
 * The Hebrew page built from index.html, the strings behind it, the messages the studio writes in
 * both languages, and the first visit script that sends a browser set to Hebrew to /he/.
 */

import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it } from "vitest";
import {
  localizePage,
  preloadFonts,
  stripMarkers,
} from "../scripts/hebrew-page";
import { LANG_KEY, t, useLanguage } from "../src/i18n";
import { MESSAGES, type Messages } from "../src/i18n/messages";
import { PAGE_HE } from "../src/i18n/page-he";
import samples from "../src/samples.json";
import { CASCADES, resultRows, summary } from "../src/studio/cascades";
import { verdict } from "../src/studio/race";

const source = readFileSync("index.html", "utf8");
const hebrew = localizePage(source, PAGE_HE);

/** Every key the page asks for, from data-i18n and data-i18n-attr. */
function pageKeys(html: string): Set<string> {
  const keys = new Set<string>();
  for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) keys.add(key!);
  for (const [, pairs] of html.matchAll(/data-i18n-attr="([^"]+)"/g))
    for (const pair of pairs!.split(",")) keys.add(pair.split(":")[1]!.trim());
  return keys;
}

afterEach(() => useLanguage("en"));

describe("the Hebrew page", () => {
  it("has Hebrew for every key the page uses, and no leftover keys", () => {
    expect([...pageKeys(source)].sort()).toEqual(Object.keys(PAGE_HE).sort());
  });

  it("is right to left and in Hebrew", () => {
    expect(hebrew).toMatch(/<html[^>]*lang="he"/);
    expect(hebrew).toMatch(/<html[^>]*dir="rtl"/);
    expect(hebrew).toContain(
      "<title>HaarLine | הפנים נשארות. כל השאר משתנה.</title>",
    );
    expect(hebrew).toContain(PAGE_HE["studio.lede"]);
  });

  it("names itself as the Hebrew page and keeps both alternates", () => {
    expect(hebrew).toContain(
      '<link rel="canonical" href="https://nitzanm23.github.io/haarline/he/">',
    );
    expect(hebrew).toContain('content="he_IL"');
    for (const page of [source, hebrew]) {
      expect(page).toMatch(
        /hreflang="en"\s+href="https:\/\/nitzanm23.github.io\/haarline\/"/,
      );
      expect(page).toMatch(
        /hreflang="he"\s+href="https:\/\/nitzanm23.github.io\/haarline\/he\/"/,
      );
      expect(page).toMatch(/hreflang="x-default"/);
    }
  });

  it("points relative links one folder up, and its home link at itself", () => {
    expect(hebrew).toContain('href="../favicon.svg"');
    expect(hebrew).toContain('src="../brand/logo.svg"');
    expect(hebrew).toMatch(/class="brand" href="\.\/"/);
  });

  it("links back to English, and leaves out the first visit script", () => {
    expect(hebrew).toMatch(
      /<a class="lang-switch" href="\.\.\/" hreflang="en" lang="en" data-lang="en">English<\/a>/,
    );
    expect(hebrew).not.toContain(LANG_KEY);
    expect(source).toContain(LANG_KEY);
  });

  it("leaves no translation markers on either page", () => {
    // Markers as attributes, not the page comment that explains them.
    const marker = /\sdata-(?:i18n(?:-attr)?="|en-only[\s=>])/;
    expect(source).toMatch(marker);
    expect(hebrew).not.toMatch(marker);
    expect(stripMarkers(source)).not.toMatch(marker);
  });

  it("fails the build when a key has no Hebrew", () => {
    const { "nav.code": _left, ...rest } = PAGE_HE;
    expect(() => localizePage(source, rest)).toThrow("nav.code");
  });
});

describe("the first visit script", () => {
  const script = source.match(/<script data-en-only>([\s\S]*?)<\/script>/)![1]!;

  /** Runs the script as a browser would, and returns where it sent the visitor. */
  function visit(languages: string[], stored: string | null) {
    let sentTo: string | null = null;
    runInNewContext(script, {
      localStorage: {
        getItem: (key: string) => (key === LANG_KEY ? stored : null),
      },
      navigator: { languages, language: languages[0] },
      location: {
        search: "",
        hash: "#loops",
        replace: (url: string) => (sentTo = url),
      },
    });
    return sentTo;
  }

  it("sends a browser set to Hebrew to the Hebrew page, keeping the section", () => {
    expect(visit(["he-IL", "en"], null)).toBe("he/#loops");
    expect(visit(["iw"], null)).toBe("he/#loops");
  });

  it("leaves every other browser on the English page", () => {
    expect(visit(["en-US", "he"], null)).toBeNull();
    expect(visit(["hr"], null)).toBeNull();
  });

  it("follows a language picked in the masthead over the browser", () => {
    expect(visit(["he-IL"], "en")).toBeNull();
    expect(visit(["en-US"], "he")).toBe("he/#loops");
  });

  it("stays on English when storage is blocked", () => {
    expect(() =>
      runInNewContext(script, {
        get localStorage(): never {
          throw new Error("SecurityError");
        },
        navigator: { languages: ["he"] },
        location: { replace: () => {} },
      }),
    ).not.toThrow();
  });
});

describe("the studio's messages", () => {
  /** Every string a catalog makes, calling each function with sample values. */
  function everyString(messages: Messages): string[] {
    // Works as the number 7 and as the text "7", for parameters of either kind.
    const seven = new String("7");
    const out: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === "string") out.push(value);
      else if (typeof value === "function")
        out.push(
          String(value(seven, seven, seven, seven, seven)),
          String(value(seven, 1, false, seven, seven)),
        );
      else if (value && typeof value === "object")
        Object.values(value).forEach(walk);
    };
    walk(messages);
    return out;
  }

  it("writes every message in both languages without a gap", () => {
    for (const messages of Object.values(MESSAGES))
      for (const text of everyString(messages)) {
        expect(text).not.toMatch(/undefined|NaN|\[object/);
        expect(text.trim()).not.toBe("");
      }
  });

  it("names every cascade and sample photo in both languages", () => {
    for (const messages of Object.values(MESSAGES)) {
      expect(Object.keys(messages.cascades.names).sort()).toEqual(
        [...CASCADES].sort(),
      );
      expect(Object.keys(messages.samples).sort()).toEqual(
        samples.map((sample) => sample.id).sort(),
      );
    }
  });

  it("writes the Hebrew studio in Hebrew", () => {
    useLanguage("he");
    expect(t().locale).toBe("he");
    const rows = resultRows(
      [["haarcascade_frontalface_default.xml", 2, 1240, 49.6]],
      "haarcascade_frontalface_default.xml",
    );
    expect(rows[2]).toEqual({
      label: "פני אדם",
      state: "found",
      text: "2 פרצופים · 1,240 התאמות · \u206650 ms\u2069",
    });
    expect(rows[0]!.text).toBe("לא רץ");
    expect(summary(1, "haarcascade_frontalface_default.xml", 9)).toBe(
      "המסווג „פני אדם” מצא פרצוף אחד, עם הכי הרבה התאמות (9). אפשר לגרור את המסגרת כדי לדייק.",
    );
    expect(verdict(800, 5, true, 102400)).toBe(
      "המערכים היו מהירים פי 160, וכל 102,400 הפיקסלים זהים.",
    );
  });
});

describe("the font preloads", () => {
  const css = [
    "@font-face{font-family:Display;font-style:normal;src:url(/x/assets/display-latin-wght-normal-a1.woff2) format('woff2-variations')}",
    "@font-face{font-family:Display;font-style:normal;src:url(/x/assets/display-latin-ext-wght-normal-a2.woff2) format('woff2-variations')}",
    "@font-face{font-family:Hebrew;font-style:normal;src:url(/x/assets/hebrew-hebrew-wght-normal-a3.woff2) format('woff2-variations')}",
    "@font-face{font-family:Hebrew;font-style:normal;src:url(/x/assets/hebrew-latin-wght-normal-a4.woff2) format('woff2-variations')}",
    ':root{--font:"Display","Hebrew",system-ui}body{font-family:var(--font)}',
  ].join("");
  const bundle = {
    "assets/site-a5.css": {
      type: "asset",
      fileName: "assets/site-a5.css",
      source: css,
    },
  } as unknown as Parameters<typeof preloadFonts>[1];
  const html =
    '<head><link rel="stylesheet" crossorigin href="/x/assets/site-a5.css"></head>';
  const preloaded = (page: string) =>
    [...page.matchAll(/rel="preload" href="([^"]+)"/g)].map(([, href]) => href);

  it("preloads the Latin file of the family that leads the stack, ahead of the styles", () => {
    const page = preloadFonts(html, bundle, false);
    expect(preloaded(page)).toEqual([
      "/x/assets/display-latin-wght-normal-a1.woff2",
    ]);
    expect(page.indexOf("preload")).toBeLessThan(page.indexOf("stylesheet"));
  });

  it("adds the Hebrew files on the Hebrew page", () => {
    expect(preloaded(preloadFonts(html, bundle, true))).toEqual([
      "/x/assets/display-latin-wght-normal-a1.woff2",
      "/x/assets/hebrew-hebrew-wght-normal-a3.woff2",
    ]);
  });

  it("leaves a page with no built styles as it is", () => {
    expect(preloadFonts("<head></head>", bundle, true)).toBe("<head></head>");
  });
});
