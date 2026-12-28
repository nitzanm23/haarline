/**
 * HaarLine: the messages between the page and the Python worker.
 */

export type Effect = "blur" | "pixelate" | "negative" | "brightness";
export type Target = "inside" | "outside";
/** x, y, width, height in image pixels. */
export type BoxTuple = [number, number, number, number];

/** A photo's pixels as a canvas gives them: four bytes per pixel, red, green, blue, alpha. */
export interface Pixels {
  width: number;
  height: number;
  pixels: ArrayBuffer;
}

export interface Job extends Pixels {
  boxes: BoxTuple[];
  effect: Effect;
  target: Target;
  setting: number | null;
}

/** One cascade OpenCV tried: its file name, how many faces it found, and the time it took. */
export type Attempt = [
  cascade: string,
  found: number,
  hits: number,
  ms: number,
];

export interface Detection {
  boxes: BoxTuple[];
  cascade: string | null;
  attempts: Attempt[];
}

export type Request =
  | { kind: "apply"; id: number; job: Job }
  /** The same job twice: once with the loop version, once with the array version. */
  | { kind: "compare"; id: number; job: Job }
  | { kind: "detect"; id: number; photo: Pixels }
  /** Loads OpenCV ahead of time, so the first search does not wait for it. */
  | { kind: "warm"; id: number };

export interface Versions {
  python: string;
  numpy: string;
  haarline: string;
}

export type Reply =
  | { kind: "ready"; versions: Versions; startMs: number }
  | { kind: "failed"; message: string }
  | { kind: "applied"; id: number; pixels: ArrayBuffer; ms: number }
  | { kind: "compared"; id: number; loopMs: number; arrayMs: number; same: boolean }
  | { kind: "detected"; id: number; detection: Detection; ms: number }
  | { kind: "warmed"; id: number; opencv: string; loadMs: number }
  | { kind: "error"; id: number; message: string };
