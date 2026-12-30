/**
 * HaarLine: the effect picker.
 *
 * The effect radios and the slider for the chosen effect's setting. Each effect keeps its own
 * setting, so going from blur to pixelate and back finds the blur where it was left.
 */

import type { Effect } from "../python/protocol";
import { EFFECTS, effectInfo, effectWord, settingText } from "./settings";

/** The elements the picker fills and reads. */
export interface EffectPickerParts {
  effects: HTMLElement;
  settingBox: HTMLElement;
  settingLabel: HTMLElement;
  settingInput: HTMLInputElement;
  settingOut: HTMLOutputElement;
}

/** The chosen effect and the setting each effect was left on. */
export class EffectPicker {
  /** The chosen effect. */
  effect: Effect = "blur";
  private readonly settings = new Map(
    EFFECTS.map((info) => [info.effect, info.setting?.start ?? 0]),
  );

  /** Draws the radios and the slider, and calls `onChange` after every change. */
  constructor(
    private readonly parts: EffectPickerParts,
    onChange: () => void,
  ) {
    const doc = parts.effects.ownerDocument;
    for (const info of EFFECTS) {
      const label = doc.createElement("label");
      label.innerHTML = `<input type="radio" name="effect" value="${info.effect}"
        ${info.effect === this.effect ? "checked" : ""} /><span></span>`;
      label.lastElementChild!.textContent = effectWord(info.label);
      parts.effects.append(label);
    }
    parts.effects.addEventListener("change", (event) => {
      this.effect = (event.target as HTMLInputElement).value as Effect;
      this.showSetting();
      onChange();
    });
    parts.settingInput.addEventListener("input", () => {
      const value = Number(parts.settingInput.value);
      this.settings.set(this.effect, value);
      parts.settingOut.textContent = settingText(this.effect, value);
      onChange();
    });
    this.showSetting();
  }

  /** The chosen effect's setting, or null for an effect that has none. */
  setting(): number | null {
    return effectInfo(this.effect).setting
      ? (this.settings.get(this.effect) ?? null)
      : null;
  }

  /** Shows the slider for the chosen effect, or hides it when the effect has no setting. */
  private showSetting(): void {
    const info = effectInfo(this.effect).setting;
    const { settingBox, settingLabel, settingInput, settingOut } = this.parts;
    settingBox.hidden = !info;
    if (!info) return;
    const value = this.settings.get(this.effect) ?? info.start;
    settingLabel.textContent = effectWord(info.label);
    settingInput.min = String(info.min);
    settingInput.max = String(info.max);
    settingInput.step = String(info.step);
    settingInput.value = String(value);
    settingOut.textContent = settingText(this.effect, value);
  }
}
