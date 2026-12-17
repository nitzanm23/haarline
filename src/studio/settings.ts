/**
 * HaarLine: the four effects as the page offers them.
 *
 * The ranges are the ones in python/src/haarline/filters.py (SETTINGS). A test reads that file
 * and fails if the two ever differ.
 */

import type { Effect } from "../python/protocol";

export interface EffectInfo {
  effect: Effect;
  label: string;
  /** What the slider controls, or null for an effect with no setting */
  setting: {
    label: string;
    min: number;
    max: number;
    step: number;
    start: number;
  } | null;
}

export const EFFECTS: EffectInfo[] = [
  {
    effect: "blur",
    label: "Blur",
    setting: { label: "Blur size", min: 3, max: 61, step: 2, start: 41 },
  },
  {
    effect: "pixelate",
    label: "Pixelate",
    setting: { label: "Block size", min: 2, max: 96, step: 1, start: 24 },
  },
  { effect: "negative", label: "Negative", setting: null },
  {
    effect: "brightness",
    label: "Brightness",
    setting: { label: "Amount", min: -120, max: 120, step: 1, start: 50 },
  },
];

/** The label and range of an effect */
export const effectInfo = (effect: Effect): EffectInfo =>
  EFFECTS.find((info) => info.effect === effect) ?? EFFECTS[0]!;

/** The setting's value as shown next to the slider */
export function settingText(effect: Effect, value: number): string {
  if (effect === "brightness") return value > 0 ? `+${value}` : String(value);
  return `${value} px`;
}
