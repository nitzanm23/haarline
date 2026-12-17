/**
 * HaarLine: studio tests.
 *
 * The cascade list, the loupe text, and the race bars and verdict.
 */

import { describe, expect, it } from "vitest";
import { CASCADES, resultRows, summary } from "../src/studio/cascades";
import { PATCH, effectWindow, explain } from "../src/studio/loupe";
import { LONGEST_MS, replayTimes, verdict } from "../src/studio/race";

describe("the cascade list", () => {
  it("names the cascades in the order detect.py runs them", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync("python/src/haarline/detect.py", "utf8");
    const order = [...source.matchAll(/"(haarcascade_[a-z_]+\.xml)"/g)].map(
      (m) => m[1],
    );
    expect(CASCADES.map((c) => c.file)).toEqual(order);
  });

  it("marks the chosen cascade, the weaker ones, and the ones that found nothing", () => {
    // The portrait as the page's OpenCV sees it: a cat cascade finds a weak face too
    const rows = resultRows(
      [
        ["haarcascade_frontalcatface.xml", 1, 9, 58.2],
        ["haarcascade_frontalcatface_extended.xml", 0, 0, 61.4],
        ["haarcascade_frontalface_default.xml", 1, 124, 49.6],
        ["haarcascade_profileface.xml", 2, 7, 70],
      ],
      "haarcascade_frontalface_default.xml",
    );
    expect(rows.map((r) => [r.state, r.text])).toEqual([
      ["weaker", "9 hits · 58 ms"],
      ["none", "None · 61 ms"],
      ["found", "124 hits · 50 ms"],
      ["weaker", "2 faces · 7 hits · 70 ms"],
    ]);
  });

  it("sums up the search in a sentence", () => {
    expect(summary(1, "haarcascade_frontalface_default.xml", 124)).toBe(
      "The human face cascade found a face with the most hits (124). Drag a box to adjust it.",
    );
    expect(summary(2, "haarcascade_frontalcatface.xml")).toContain(
      "found 2 faces.",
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
