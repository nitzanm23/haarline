/**
 * HaarLine: settings tests.
 *
 * The page's settings match the package's, and the sample photos.
 */

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import samples from "../src/samples.json";
import { pythonCall } from "../src/studio/code";
import { downloadName, fitSize } from "../src/studio/photo";
import { EFFECTS, settingText } from "../src/studio/settings";

describe("the page and the package agree", () => {
  it("offers the same setting ranges as haarline.filters.SETTINGS", () => {
    const source = readFileSync("python/src/haarline/filters.py", "utf8");
    for (const info of EFFECTS) {
      const match = source.match(
        new RegExp(`"${info.effect}": \\((-?\\d+), (-?\\d+), (-?\\d+)\\)`),
      );
      expect(match, info.effect).not.toBeNull();
      const [, min, max, start] = match!.map(Number);
      if (info.setting) expect(info.setting).toMatchObject({ min, max, start });
    }
  });

  it("writes out a call that the package accepts", () => {
    expect(
      pythonCall([{ x: 1, y: 2, width: 3, height: 4 }], "outside", "blur", 41),
    ).toBe(
      [
        "from haarline import Box, apply_effect, target_mask",
        "",
        "boxes = [Box(1, 2, 3, 4)]",
        'mask = target_mask(image.shape, boxes, "outside")',
        'result = apply_effect(image, mask, "blur", 41)',
      ].join("\n"),
    );
    expect(pythonCall([], "inside", "negative", null)).toContain(
      'apply_effect(image, mask, "negative")',
    );
  });

  it("has a web copy and a thumbnail at the working size for every sample", () => {
    for (const sample of samples) {
      for (const file of [`${sample.id}.webp`, `${sample.id}-thumb.webp`])
        expect(() => readFileSync(`public/samples/${file}`)).not.toThrow();
      expect(Math.max(sample.width, sample.height)).toBe(1280);
    }
  });
});

describe("small helpers", () => {
  it("scales big photos down to 1280 on the long side and leaves small ones", () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 1280, height: 960 });
    expect(fitSize(640, 480)).toEqual({ width: 640, height: 480 });
  });

  it("makes a safe download name", () => {
    expect(downloadName("My Dog (2).JPG", "blur")).toBe("my-dog-2-blur.png");
    expect(downloadName("???.png", "negative")).toBe("photo-negative.png");
  });

  it("shows the setting with its unit", () => {
    expect(settingText("blur", 41)).toBe("41 px");
    expect(settingText("brightness", 50)).toBe("+50");
    expect(settingText("brightness", -10)).toBe("-10");
  });
});
