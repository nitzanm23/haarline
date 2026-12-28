/**
 * HaarLine: the Python call the page just ran, written out so it can be pasted into the
 * notebook or a script.
 */

import type { Effect, Target } from "../python/protocol";
import type { Box } from "./geometry";

/** The Python call that made the picture, as the page shows it. */
export function pythonCall(
  boxes: Box[],
  target: Target,
  effect: Effect,
  setting: number | null,
): string {
  const list = boxes
    .map((b) => `Box(${b.x}, ${b.y}, ${b.width}, ${b.height})`)
    .join(", ");
  const args = setting === null ? `"${effect}"` : `"${effect}", ${setting}`;
  return [
    "from haarline import Box, apply_effect, target_mask",
    "",
    `boxes = [${list}]`,
    `mask = target_mask(image.shape, boxes, "${target}")`,
    `result = apply_effect(image, mask, ${args})`,
  ].join("\n");
}
