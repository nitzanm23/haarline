/**
 * HaarLine: geometry tests.
 *
 * Drawing, moving, resizing, and scaling boxes.
 */

import { describe, expect, it } from "vitest";
import {
  MIN_BOX,
  boxFromCorners,
  centerBox,
  moveBox,
  resizeBox,
  scaleBox,
  toImagePoint,
} from "../src/studio/geometry";

const image = { width: 400, height: 300 };

describe("boxes on the photo", () => {
  it("draws the same box whichever way the drag goes", () => {
    const box = { x: 10, y: 20, width: 90, height: 60 };
    expect(boxFromCorners({ x: 10, y: 20 }, { x: 100, y: 80 }, image)).toEqual(
      box,
    );
    expect(boxFromCorners({ x: 100, y: 80 }, { x: 10, y: 20 }, image)).toEqual(
      box,
    );
  });

  it("keeps a drawn box inside the photo and at least the smallest size", () => {
    const box = boxFromCorners({ x: 398, y: 299 }, { x: 399, y: 300 }, image);
    expect(box.width).toBe(MIN_BOX);
    expect(box.x + box.width).toBeLessThanOrEqual(image.width);
    expect(box.y + box.height).toBeLessThanOrEqual(image.height);
  });

  it("stops a moved box at the edges", () => {
    const box = { x: 300, y: 200, width: 80, height: 80 };
    expect(moveBox(box, 500, 500, image)).toMatchObject({ x: 320, y: 220 });
    expect(moveBox(box, -900, -900, image)).toMatchObject({ x: 0, y: 0 });
  });

  it("resizes from the bottom right corner within limits", () => {
    const box = { x: 300, y: 200, width: 80, height: 80 };
    expect(resizeBox(box, 50, 50, image)).toMatchObject({
      width: 100,
      height: 100,
    });
    expect(resizeBox(box, -500, -500, image)).toMatchObject({
      width: MIN_BOX,
      height: MIN_BOX,
    });
  });

  it("turns a screen point into image pixels", () => {
    const rect = { left: 100, top: 50, width: 200, height: 150 };
    expect(toImagePoint(200, 125, rect, image)).toEqual({ x: 200, y: 150 });
    expect(toImagePoint(0, 0, rect, image)).toEqual({ x: 0, y: 0 });
  });

  it("scales a box to a smaller copy of the photo", () => {
    const box = { x: 200, y: 100, width: 100, height: 100 };
    expect(scaleBox(box, image, { width: 200, height: 150 })).toEqual({
      x: 100,
      y: 50,
      width: 50,
      height: 50,
    });
  });

  it("starts a box in the middle when no face was found", () => {
    expect(centerBox(image)).toEqual({
      x: 150,
      y: 100,
      width: 100,
      height: 100,
    });
  });
});
