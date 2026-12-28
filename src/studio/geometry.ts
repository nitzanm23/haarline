/**
 * HaarLine: boxes on the photo, in image pixels. Pure functions, so the tests can run them.
 */

import type { BoxTuple } from "../python/protocol";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Smaller boxes are hard to see and to grab. */
export const MIN_BOX = 12;

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** The box between two dragged corners, in any direction, kept inside the image. */
export function boxFromCorners(
  a: { x: number; y: number },
  b: { x: number; y: number },
  image: Size,
): Box {
  const left = clamp(Math.round(Math.min(a.x, b.x)), 0, image.width - MIN_BOX);
  const top = clamp(Math.round(Math.min(a.y, b.y)), 0, image.height - MIN_BOX);
  const right = clamp(
    Math.round(Math.max(a.x, b.x)),
    left + MIN_BOX,
    image.width,
  );
  const bottom = clamp(
    Math.round(Math.max(a.y, b.y)),
    top + MIN_BOX,
    image.height,
  );
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Moves a box without letting any part of it leave the image. */
export function moveBox(box: Box, dx: number, dy: number, image: Size): Box {
  return {
    ...box,
    x: clamp(Math.round(box.x + dx), 0, image.width - box.width),
    y: clamp(Math.round(box.y + dy), 0, image.height - box.height),
  };
}

/** Grows or shrinks a box from its bottom right corner. */
export function resizeBox(box: Box, dw: number, dh: number, image: Size): Box {
  return {
    ...box,
    width: clamp(Math.round(box.width + dw), MIN_BOX, image.width - box.x),
    height: clamp(Math.round(box.height + dh), MIN_BOX, image.height - box.y),
  };
}

/** A point on screen, inside the element showing the photo, in image pixels. */
export function toImagePoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  image: Size,
) {
  return {
    x: clamp(
      ((clientX - rect.left) / rect.width) * image.width,
      0,
      image.width,
    ),
    y: clamp(
      ((clientY - rect.top) / rect.height) * image.height,
      0,
      image.height,
    ),
  };
}

/** The same box on an image scaled to another size. */
export function scaleBox(box: Box, from: Size, to: Size): Box {
  const sx = to.width / from.width;
  const sy = to.height / from.height;
  const x = Math.round(box.x * sx);
  const y = Math.round(box.y * sy);
  return {
    x,
    y,
    width: Math.max(1, Math.min(to.width - x, Math.round(box.width * sx))),
    height: Math.max(1, Math.min(to.height - y, Math.round(box.height * sy))),
  };
}

/** A box as the [x, y, width, height] tuple Python reads. */
export const toTuple = (box: Box): BoxTuple => [
  box.x,
  box.y,
  box.width,
  box.height,
];

/** A box back from the tuple Python returns. */
export const fromTuple = ([x, y, width, height]: BoxTuple): Box => ({
  x,
  y,
  width,
  height,
});

/** A starting box for a photo with no face found: a square in the middle, a third of its size. */
export function centerBox(image: Size): Box {
  const side = Math.round(Math.min(image.width, image.height) / 3);
  return {
    x: Math.round((image.width - side) / 2),
    y: Math.round((image.height - side) / 2),
    width: side,
    height: side,
  };
}
