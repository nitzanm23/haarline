/**
 * HaarLine: the words the studio writes while it runs, in English and Hebrew.
 *
 * The page's fixed text lives in index.html (English) and page-he.ts (Hebrew). This file holds
 * what the script writes: the status line, the cascade rows, the loupe, the race, and the errors.
 * Messages that take values are functions, so TypeScript checks that both languages take the
 * same values and that neither misses one. Numbers are formatted for the language.
 */

export type Lang = "en" | "he";

export interface Messages {
  /** BCP 47 tag for number formatting. */
  locale: string;
  ms(ms: number, digits?: number): string;
  status: {
    loadingOpenCV(versions: string): string;
    ready(versions: string): string;
    applied(versions: string, ms: number): string;
    detected(versions: string, ms: number): string;
    opencvFailed(reason: string): string;
    pythonFailed(reason: string): string;
  };
  /** The sample photos, by id in samples.json. */
  samples: Record<string, string>;
  cascades: {
    /** The cascades, by their file in detect.py. */
    names: Record<string, string>;
    notRun: string;
    none(time: string): string;
    hits(found: number, hits: number, time: string): string;
    searching: string;
    waiting: string;
    nothingFound: string;
    summary(name: string, found: number, hits: number): string;
  };
  effects: {
    blur: string;
    pixelate: string;
    negative: string;
    brightness: string;
    blurSize: string;
    blockSize: string;
    amount: string;
  };
  loupe: {
    untouched: string;
    blur(size: number): string;
    pixelate(size: number): string;
    negative: string;
    brightness(amount: number): string;
    pixel(x: number, y: number, before: string, after: string): string;
  };
  race: {
    needBox: string;
    running: string;
    verdict(times: number, pixels: number, same: boolean): string;
  };
  camera: {
    waiting: string;
    ready: string;
    blocked: string;
    missing: string;
  };
  unreadable: string;
  box: {
    remove(index: number): string;
    label(
      index: number,
      width: number,
      height: number,
      x: number,
      y: number,
    ): string;
  };
}

const numberIn =
  (locale: string) =>
  (value: number, digits = 0): string =>
    value.toLocaleString(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

const n = numberIn("en");

export const en: Messages = {
  locale: "en",
  ms: (ms, digits = 0) => `${n(ms, digits)} ms`,
  status: {
    loadingOpenCV: (versions) =>
      `${versions} · loading OpenCV for face detection (11 MB, once)…`,
    ready: (versions) => `${versions} · ready`,
    applied: (versions, ms) => `${versions} · apply_effect ran in ${n(ms)} ms`,
    detected: (versions, ms) => `${versions} · detect_faces ran in ${n(ms)} ms`,
    opencvFailed: (reason) => `OpenCV could not load: ${reason}`,
    pythonFailed: (reason) => `Python could not start: ${reason}`,
  },
  samples: {
    dog: "Dog",
    cat: "Cat",
    person: "Portrait",
    astronaut: "Astronaut",
  },
  cascades: {
    names: {
      "haarcascade_frontalcatface.xml": "Cat face",
      "haarcascade_frontalcatface_extended.xml": "Cat face, extended",
      "haarcascade_frontalface_default.xml": "Human face",
      "haarcascade_profileface.xml": "Human profile",
    },
    notRun: "Not run",
    none: (time) => `None · ${time}`,
    hits: (found, hits, time) =>
      `${found > 1 ? `${n(found)} faces · ` : ""}${n(hits)} hits · ${time}`,
    searching: "Searching…",
    waiting: "Waiting",
    nothingFound:
      "No cascade found a face. Drag on the photo to draw a box around it.",
    summary: (name, found, hits) => {
      const faces = found === 1 ? "a face" : `${n(found)} faces`;
      const strength = hits > 0 ? ` with the most hits (${n(hits)})` : "";
      return `The ${name.toLowerCase()} cascade found ${faces}${strength}. Drag a box to adjust it.`;
    },
  },
  effects: {
    blur: "Blur",
    pixelate: "Pixelate",
    negative: "Negative",
    brightness: "Brightness",
    blurSize: "Blur size",
    blockSize: "Block size",
    amount: "Amount",
  },
  loupe: {
    untouched: "Not in the area being changed, so it is untouched.",
    blur: (size) => `The average of the ${size} × ${size} square around it.`,
    pixelate: (size) => `The average color of its ${size} × ${size} block.`,
    negative: "Each channel turned into 255 minus itself.",
    brightness: (amount) =>
      `${amount > 0 ? "Plus" : "Minus"} ${Math.abs(amount)} on each channel, kept within 0 to 255.`,
    pixel: (x, y, before, after) => `Pixel ${x}, ${y}: ${before} → ${after}.`,
  },
  race: {
    needBox: "Find a face or draw a box first, so there is work to time.",
    running: "Running…",
    verdict: (times, pixels, same) =>
      `The arrays were ${n(times)} times faster, ${
        same
          ? `and every one of the ${n(pixels)} pixels matches.`
          : "but the pixels differ."
      }`,
  },
  camera: {
    waiting: "Waiting for the camera…",
    ready: "Look at the camera, then take the photo.",
    blocked:
      "The camera was blocked. Allow it in the browser's site settings, or upload a photo.",
    missing: "No camera could be opened. Upload a photo instead.",
  },
  unreadable:
    "That file could not be opened as a photo. Try a JPEG, PNG, or WebP.",
  box: {
    remove: (index) => `Remove box ${index}`,
    label: (index, width, height, x, y) =>
      `Box ${index}: ${width} by ${height} pixels at ${x}, ${y}. ` +
      "Arrow keys move it, Shift and the arrow keys resize it, Delete removes it.",
  },
};

const h = numberIn("he");

/** Hebrew addresses the reader in the plural, which is the usual gender neutral form. */
export const he: Messages = {
  locale: "he",
  // Isolated left to right, or a Hebrew line would show "ms 50".
  ms: (ms, digits = 0) => `\u2066${h(ms, digits)} ms\u2069`,
  status: {
    loadingOpenCV: (versions) =>
      `${versions} · טוען את OpenCV לזיהוי פנים (11 MB, פעם אחת)…`,
    ready: (versions) => `${versions} · מוכן`,
    applied: (versions, ms) => `${versions} · apply_effect רץ ב־${he.ms(ms)}`,
    detected: (versions, ms) => `${versions} · detect_faces רץ ב־${he.ms(ms)}`,
    opencvFailed: (reason) => `לא ניתן היה לטעון את OpenCV: ${reason}`,
    pythonFailed: (reason) => `לא ניתן היה להפעיל את Python: ${reason}`,
  },
  samples: {
    dog: "כלב",
    cat: "חתול",
    person: "דיוקן",
    astronaut: "אסטרונאוטית",
  },
  cascades: {
    names: {
      "haarcascade_frontalcatface.xml": "פני חתול",
      "haarcascade_frontalcatface_extended.xml": "פני חתול, גרסה מורחבת",
      "haarcascade_frontalface_default.xml": "פני אדם",
      "haarcascade_profileface.xml": "פרופיל של אדם",
    },
    notRun: "לא רץ",
    none: (time) => `אין · ${time}`,
    hits: (found, hits, time) =>
      `${found > 1 ? `${h(found)} פרצופים · ` : ""}${h(hits)} התאמות · ${time}`,
    searching: "מחפש…",
    waiting: "ממתין",
    nothingFound:
      "אף מסווג לא מצא פנים. גררו על התמונה כדי לצייר מסגרת סביב הפנים.",
    summary: (name, found, hits) => {
      const faces = found === 1 ? "פרצוף אחד" : `${h(found)} פרצופים`;
      const strength = hits > 0 ? `, עם הכי הרבה התאמות (${h(hits)})` : "";
      return `המסווג „${name}” מצא ${faces}${strength}. אפשר לגרור את המסגרת כדי לדייק.`;
    },
  },
  effects: {
    blur: "טשטוש",
    pixelate: "פיקסול",
    negative: "נגטיב",
    brightness: "בהירות",
    blurSize: "גודל הטשטוש",
    blockSize: "גודל הריבוע",
    amount: "עוצמה",
  },
  loupe: {
    untouched: "מחוץ לאזור שמשתנה, ולכן לא נגעו בו.",
    blur: (size) => `הממוצע של הריבוע בגודל ${size} × ${size} שסביבו.`,
    pixelate: (size) => `הצבע הממוצע של הריבוע שלו, בגודל ${size} × ${size}.`,
    negative: "כל ערוץ הפך ל־255 פחות הערך שלו.",
    brightness: (amount) =>
      `${amount > 0 ? "תוספת של" : "הפחתה של"} ${Math.abs(amount)} בכל ערוץ, בתוך הטווח 0 עד 255.`,
    pixel: (x, y, before, after) =>
      // Isolated left to right, so the before → after values read in order.
      `פיקסל ${x}, ${y}: \u2066${before} → ${after}\u2069.`,
  },
  race: {
    needBox: "קודם מצאו פנים או ציירו מסגרת, כדי שיהיה מה למדוד.",
    running: "רץ…",
    verdict: (times, pixels, same) =>
      `המערכים היו מהירים פי ${h(times)}, ${
        same ? `וכל ${h(pixels)} הפיקסלים זהים.` : "אבל הפיקסלים שונים."
      }`,
  },
  camera: {
    waiting: "ממתין למצלמה…",
    ready: "הסתכלו למצלמה, ואז צלמו.",
    blocked:
      "הגישה למצלמה נחסמה. אפשר לאשר אותה בהגדרות האתר בדפדפן, או להעלות תמונה.",
    missing: "לא ניתן היה לפתוח מצלמה. אפשר להעלות תמונה במקום.",
  },
  unreadable: "לא ניתן לפתוח את הקובץ הזה כתמונה. נסו JPEG, PNG או WebP.",
  box: {
    remove: (index) => `הסרת מסגרת ${index}`,
    label: (index, width, height, x, y) =>
      `מסגרת ${index}: ${width} על ${height} פיקסלים, במיקום ${x}, ${y}. ` +
      "החצים מזיזים אותה, Shift עם החצים משנה את גודלה, ו־Delete מסיר אותה.",
  },
};

export const MESSAGES: Record<Lang, Messages> = { en, he };
