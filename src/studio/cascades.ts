/**
 * HaarLine: the face search as the page shows it.
 *
 * While OpenCV works, the corner marks hunt over the photo like a camera finding focus. When the
 * answer comes back, the list of cascades fills in one row at a time with the real counts, hits
 * and times from detect.py, the strongest is marked, and then the marks lock onto the faces.
 */

import type { Attempt } from "../python/protocol";

/** The cascades in the order detect.py runs them, with names a person can read */
export const CASCADES: { file: string; label: string }[] = [
  { file: "haarcascade_frontalcatface.xml", label: "Cat face" },
  {
    file: "haarcascade_frontalcatface_extended.xml",
    label: "Cat face, extended",
  },
  { file: "haarcascade_frontalface_default.xml", label: "Human face" },
  { file: "haarcascade_profileface.xml", label: "Human profile" },
];

export type RowState = "waiting" | "searching" | "found" | "weaker" | "none";

export interface Row {
  label: string;
  state: RowState;
  text: string;
}

/** What each row says once the search is done. The cascade detect.py chose is "found" */
export function resultRows(attempts: Attempt[], chosen: string | null): Row[] {
  return CASCADES.map(({ file, label }) => {
    const attempt = attempts.find(([cascade]) => cascade === file);
    if (!attempt) return { label, state: "none", text: "Not run" };
    const [, found, hits, ms] = attempt;
    const time = `${Math.round(ms)} ms`;
    if (found === 0) return { label, state: "none", text: `None · ${time}` };
    const state = file === chosen ? "found" : "weaker";
    const faces = found > 1 ? `${found} faces · ` : "";
    return { label, state, text: `${faces}${hits} hits · ${time}` };
  });
}

/** The cascade list before and during a search: every row waiting, or searching */
export const waitingRows = (state: "waiting" | "searching"): Row[] =>
  CASCADES.map(({ label }) => ({
    label,
    state,
    text: state === "searching" ? "Searching…" : "Waiting",
  }));

/** The note under the list once the search is done */
export function summary(
  found: number,
  cascade: string | null,
  hits = 0,
): string {
  if (found === 0 || !cascade)
    return "No cascade found a face. Drag on the photo to draw a box around it.";
  const label =
    CASCADES.find(({ file }) => file === cascade)?.label.toLowerCase() ??
    cascade;
  const faces = found === 1 ? "a face" : `${found} faces`;
  const strength = hits > 0 ? ` with the most hits (${hits})` : "";
  return `The ${label} cascade found ${faces}${strength}. Drag a box to adjust it.`;
}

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
            : { ...row, state: "searching", text: "Searching…" };
        item.className = `cascade is-${shown.state}`;
        item.innerHTML = `<span class="cascade-name"></span><span class="cascade-text"></span>`;
        (item.firstElementChild as HTMLElement).textContent = row.label;
        (item.lastElementChild as HTMLElement).textContent = shown.text;
        return item;
      }),
    );
  }

  /** Fills the rows in one by one. Resolves when the last row is shown */
  async reveal(rows: Row[], stepMs: number) {
    for (let visible = 1; visible <= rows.length; visible++) {
      this.render(rows, visible);
      if (stepMs > 0)
        await new Promise((resolve) => setTimeout(resolve, stepMs));
    }
  }
}
