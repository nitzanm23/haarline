/**
 * HaarLine: the sample photos.
 *
 * A row of radio buttons with a thumbnail for each sample. Picking one asks the studio to open
 * it. Opening the user's own photo clears the choice.
 */

import { t } from "../i18n";

/** One sample photo from samples.json. */
export interface Sample {
  id: string;
  label: string;
}

/** The sample radios: which one is checked, and what to call when that changes. */
export class SamplePicker {
  /** Draws a radio and a thumbnail for each sample, and calls `onPick` with the chosen id. */
  constructor(
    private readonly box: HTMLElement,
    readonly samples: Sample[],
    base: string,
    onPick: (id: string) => void,
  ) {
    const doc = box.ownerDocument;
    for (const [index, sample] of samples.entries()) {
      const label = doc.createElement("label");
      label.className = "sample";
      label.innerHTML = `<input type="radio" name="sample" value="${sample.id}" />
        <img src="${base}samples/${sample.id}-thumb.webp" alt="" width="80" height="80"
          loading="${index === 0 ? "eager" : "lazy"}" />
        <span></span>`;
      label.lastElementChild!.textContent =
        t().samples[sample.id] ?? sample.label;
      box.append(label);
    }
    box.addEventListener("change", (event) => {
      onPick((event.target as HTMLInputElement).value);
    });
  }

  /** Checks the sample's radio and returns it, or the first sample for an unknown id. */
  select(id: string): Sample {
    const sample = this.samples.find((s) => s.id === id) ?? this.samples[0]!;
    const radio = this.box.querySelector<HTMLInputElement>(
      `input[value="${sample.id}"]`,
    );
    if (radio) radio.checked = true;
    return sample;
  }

  /** Unchecks every sample, for when the user opens a photo of their own. */
  clear(): void {
    for (const radio of this.box.querySelectorAll("input"))
      radio.checked = false;
  }
}
