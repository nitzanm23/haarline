/**
 * HaarLine: the face search as the page shows it.
 *
 * While OpenCV works, the corner marks hunt over the photo like a camera finding focus. When the
 * answer comes back, the list of cascades fills in one row at a time with the real counts, hits
 * and times from detect.py, the strongest is marked, and then the marks lock onto the faces.
 */

import { t } from "../i18n";
import type { Attempt } from "../python/protocol";

/** The cascades in the order detect.py runs them. */
export const CASCADES = [
  "haarcascade_frontalcatface.xml",
  "haarcascade_frontalcatface_extended.xml",
  "haarcascade_frontalface_default.xml",
  "haarcascade_profileface.xml",
];

/** A cascade's name as a person reads it, in the page's language. */
export const cascadeName = (file: string): string =>
  t().cascades.names[file] ?? file;

export type RowState = "waiting" | "searching" | "found" | "weaker" | "none";

export interface Row {
  label: string;
  state: RowState;
  text: string;
}

/** What each row says once the search is done. The cascade detect.py chose is "found". */
export function resultRows(attempts: Attempt[], chosen: string | null): Row[] {
  const text = t();
  return CASCADES.map((file) => {
    const label = cascadeName(file);
    const attempt = attempts.find(([cascade]) => cascade === file);
    if (!attempt) return { label, state: "none", text: text.cascades.notRun };
    const [, found, hits, ms] = attempt;
    const time = text.ms(ms);
    if (found === 0)
      return { label, state: "none", text: text.cascades.none(time) };
    const state = file === chosen ? "found" : "weaker";
    return { label, state, text: text.cascades.hits(found, hits, time) };
  });
}

/** The cascade list before and during a search: every row waiting, or searching. */
export const waitingRows = (state: "waiting" | "searching"): Row[] =>
  CASCADES.map((file) => ({
    label: cascadeName(file),
    state,
    text: state === "searching" ? t().cascades.searching : t().cascades.waiting,
  }));

/** The note under the list once the search is done. */
export function summary(
  found: number,
  cascade: string | null,
  hits = 0,
): string {
  if (found === 0 || !cascade) return t().cascades.nothingFound;
  return t().cascades.summary(cascadeName(cascade), found, hits);
}

/** The face search on screen: the hunting marks, then each cascade's result. */
export class CascadeList {
  constructor(private list: HTMLOListElement) {
    this.render(waitingRows("waiting"));
  }

  render(rows: Row[], visible = rows.length) {
    this.list.replaceChildren(
      ...rows.map((row, index) => {
        const item = document.createElement("li");
        const shown =
          index < visible
            ? row
            : { ...row, state: "searching", text: t().cascades.searching };
        item.className = `cascade is-${shown.state}`;
        item.innerHTML = `<span class="cascade-name"></span><span class="cascade-text"></span>`;
        (item.firstElementChild as HTMLElement).textContent = row.label;
        (item.lastElementChild as HTMLElement).textContent = shown.text;
        return item;
      }),
    );
  }

  /** Fills the rows in one by one. Resolves when the last row is shown. */
  async reveal(rows: Row[], stepMs: number) {
    for (let visible = 1; visible <= rows.length; visible++) {
      this.render(rows, visible);
      if (stepMs > 0)
        await new Promise((resolve) => setTimeout(resolve, stepMs));
    }
  }
}
