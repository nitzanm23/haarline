/**
 * HaarLine: the four effects as the page offers them.
 *
 * The ranges are the ones in python/src/haarline/filters.py (SETTINGS). A test reads that file
 * and fails if the two ever differ.
 */

import { t } from "../i18n";
import type { Messages } from "../i18n";
import type { Effect } from "../python/protocol";

type EffectWord = keyof Messages["effects"];

export interface EffectInfo {
  effect: Effect;
  /** The effect's name in the messages (i18n/messages.ts). */
  label: EffectWord;
  /** What the slider controls, or null for an effect with no setting. */
  setting: {
    label: EffectWord;
    min: number;
    max: number;
    step: number;
    start: number;
  } | null;
}

export const EFFECTS: EffectInfo[] = [
  {
    effect: "blur",
    label: "blur",
    setting: { label: "blurSize", min: 3, max: 61, step: 2, start: 41 },
  },
  {
    effect: "pixelate",
    label: "pixelate",
    setting: { label: "blockSize", min: 2, max: 96, step: 1, start: 24 },
  },
  { effect: "negative", label: "negative", setting: null },
  {
    effect: "brightness",
    label: "brightness",
    setting: { label: "amount", min: -120, max: 120, step: 1, start: 50 },
  },
];

/** The label and range of an effect. */
export const effectInfo = (effect: Effect): EffectInfo =>
  EFFECTS.find((info) => info.effect === effect) ?? EFFECTS[0]!;

/** A name from EffectInfo, in the page's language. */
export const effectWord = (word: EffectWord): string => t().effects[word];

/** The setting's value as shown next to the slider. */
export function settingText(effect: Effect, value: number): string {
  if (effect === "brightness") return value > 0 ? `+${value}` : String(value);
  return `${value} px`;
}
