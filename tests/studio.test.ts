import { describe, expect, it } from "vitest";
import { CASCADES, resultRows, summary } from "../src/studio/cascades";
import { PATCH, effectWindow, explain } from "../src/studio/loupe";
import { LONGEST_MS, replayTimes, verdict } from "../src/studio/race";

describe("the cascade list", () => {
  it("names the cascades in the order detect.py tries them", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync("python/src/haarline/detect.py", "utf8");
    const order = [...source.matchAll(/"(haarcascade_[a-z_]+\.xml)"/g)].map(
      (m) => m[1],
    );
    expect(CASCADES.map((c) => c.file)).toEqual(order);
  });

  it("marks what each cascade found, and the ones never tried", () => {
    const rows = resultRows([
      ["haarcascade_frontalcatface.xml", 0, 81.6],
      ["haarcascade_frontalcatface_extended.xml", 1, 79.2],
    ]);
    expect(rows.map((r) => [r.state, r.text])).toEqual([
      ["none", "None · 82 ms"],
      ["found", "1 found · 79 ms"],
      ["skipped", "Not needed"],
      ["skipped", "Not needed"],
    ]);
  });

  it("sums up the search in a sentence", () => {
    expect(summary(1, "haarcascade_frontalface_default.xml")).toBe(
      "The human face cascade found a face. Drag a box to adjust it.",
    );
    expect(summary(2, "haarcascade_frontalcatface.xml")).toContain(
      "found 2 faces",
    );
    expect(summary(0, null)).toContain("Drag on the photo");
  });
});

describe("the loupe", () => {
  it("outlines the square a blur averages, centered on the pixel", () => {
    expect(effectWindow("blur", 5, 100, 100)).toEqual({
      left: 8,
      top: 8,
      size: 5,
    });
  });

  it("outlines the block a pixel belongs to when pixelating", () => {
    // Pixel 26 with blocks of 8 sits 2 pixels into its block, so the block starts 2 left
    const half = Math.floor(PATCH / 2);
    expect(effectWindow("pixelate", 8, 26, 40)).toEqual({
      left: half - 2,
      top: half,
      size: 8,
    });
    expect(effectWindow("negative", null, 3, 3)).toBeNull();
  });

  it("explains each effect in a line", () => {
    expect(explain("blur", 41, true)).toContain("41 × 41 square");
    expect(explain("brightness", -20, true)).toContain("Minus 20");
    expect(explain("negative", null, false)).toContain("untouched");
  });
});

describe("the race", () => {
  it("keeps the real ratio between the two bars", () => {
    const replay = replayTimes(800, 40);
    expect(replay.loops).toBe(800);
    expect(replay.share).toBeCloseTo(40 / 800);
    expect(replay.arrays).toBeCloseTo(40);
  });

  it("never runs longer than the longest replay, or shows an invisible bar", () => {
    const replay = replayTimes(60_000, 1);
    expect(replay.loops).toBe(LONGEST_MS);
    expect(replay.share).toBe(0.01);
  });

  it("states the result", () => {
    expect(verdict(800, 5, true, 68_160)).toBe(
      "The arrays were 160 times faster, and every one of the 68,160 pixels matches.",
    );
    expect(verdict(10, 5, false, 4)).toContain("differ");
  });
});
