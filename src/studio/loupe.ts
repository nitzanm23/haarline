/**
 * HaarLine: the loupe, a magnifier that shows the real pixels under the pointer.
 *
 * It draws the 21 x 21 pixels around the pointer twice, before and after, each seven times
 * bigger, with the pixel under the pointer marked. On the before side it outlines the pixels the
 * effect read to make that one pixel: the square a blur averages, or the block a pixelate fills.
 */

import type { Effect } from "../python/protocol";

export const PATCH = 21;
export const ZOOM = 7;
const SIDE = PATCH * ZOOM;

/** The square of source pixels the effect used for the pixel at (x, y), in patch coordinates */
export function effectWindow(
  effect: Effect,
  setting: number | null,
  x: number,
  y: number,
): { left: number; top: number; size: number } | null {
  const half = Math.floor(PATCH / 2);
  if (effect === "blur" && setting) {
    // The blur averages a setting x setting square centered on the pixel
    const left = half - Math.floor(setting / 2);
    return { left, top: left, size: setting };
  }
  if (effect === "pixelate" && setting) {
    // Blocks start at multiples of the block size, counted from the top left of the photo
    return {
      left: half - (x % setting),
      top: half - (y % setting),
      size: setting,
    };
  }
  return null;
}

/** One line on what the effect did to the pixel under the pointer */
export function explain(
  effect: Effect,
  setting: number | null,
  changed: boolean,
): string {
  if (!changed) return "Not in the area being changed, so it is untouched.";
  if (effect === "blur")
    return `The average of the ${setting} × ${setting} square around it.`;
  if (effect === "pixelate")
    return `The average color of its ${setting} × ${setting} block.`;
  if (effect === "negative")
    return "Each channel turned into 255 minus itself.";
  const amount = setting ?? 0;
  return `${amount > 0 ? "Plus" : "Minus"} ${Math.abs(amount)} on each channel, kept within 0 to 255.`;
}

/** The red, green and blue values of the pixel at index, as the loupe prints them */
export const rgb = (data: Uint8ClampedArray, index: number) =>
  `${data[index]}, ${data[index + 1]}, ${data[index + 2]}`;

export class Loupe {
  private context: CanvasRenderingContext2D | null;

  constructor(
    private element: HTMLElement,
    private canvas: HTMLCanvasElement,
    private text: HTMLElement,
  ) {
    this.context = canvas.getContext("2d");
  }

  hide() {
    this.element.hidden = true;
  }

  show(options: {
    x: number;
    y: number;
    beforeCanvas: HTMLCanvasElement;
    afterCanvas: HTMLCanvasElement;
    before: ImageData;
    after: ImageData;
    effect: Effect;
    setting: number | null;
    changed: boolean;
  }) {
    const {
      x,
      y,
      beforeCanvas,
      afterCanvas,
      before,
      after,
      effect,
      setting,
      changed,
    } = options;
    const { width, height } = before;
    this.element.hidden = false;
    this.element.style.left = `${(x / width) * 100}%`;
    this.element.style.top = `${(y / height) * 100}%`;
    this.element.classList.toggle("is-left", x > width * 0.5);
    this.element.classList.toggle("is-up", y > height * 0.55);

    const context = this.context;
    if (context) {
      context.imageSmoothingEnabled = false;
      context.fillStyle = "#1c2228";
      context.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this.patch(context, beforeCanvas, x, y, 0);
      this.patch(context, afterCanvas, x, y, SIDE + 8);
      const window = changed ? effectWindow(effect, setting, x, y) : null;
      if (window) {
        // Clipped to the patch, since a big blur reads more pixels than the loupe shows
        context.save();
        context.beginPath();
        context.rect(0, 0, SIDE, SIDE);
        context.clip();
        context.strokeStyle = "#ffffff";
        context.setLineDash([4, 3]);
        context.lineWidth = 1.5;
        context.strokeRect(
          window.left * ZOOM + 1,
          window.top * ZOOM + 1,
          window.size * ZOOM - 2,
          window.size * ZOOM - 2,
        );
        context.restore();
      }
    }

    const index = (y * width + x) * 4;
    this.text.textContent =
      `Pixel ${x}, ${y}: ${rgb(before.data, index)} → ${rgb(after.data, index)}. ` +
      explain(effect, setting, changed);
  }

  /** Draws the patch around (x, y) from one canvas, starting at `left`, and marks the center */
  private patch(
    context: CanvasRenderingContext2D,
    source: HTMLCanvasElement,
    x: number,
    y: number,
    left: number,
  ) {
    const half = Math.floor(PATCH / 2);
    context.drawImage(
      source,
      x - half,
      y - half,
      PATCH,
      PATCH,
      left,
      0,
      SIDE,
      SIDE,
    );
    context.strokeStyle = "rgba(255, 255, 255, 0.1)";
    context.lineWidth = 1;
    context.beginPath();
    for (let i = 1; i < PATCH; i++) {
      context.moveTo(left + i * ZOOM + 0.5, 0);
      context.lineTo(left + i * ZOOM + 0.5, SIDE);
      context.moveTo(left, i * ZOOM + 0.5);
      context.lineTo(left + SIDE, i * ZOOM + 0.5);
    }
    context.stroke();
    context.strokeStyle = "#e0368f";
    context.lineWidth = 2;
    context.strokeRect(
      left + half * ZOOM + 1,
      half * ZOOM + 1,
      ZOOM - 2,
      ZOOM - 2,
    );
  }
}
