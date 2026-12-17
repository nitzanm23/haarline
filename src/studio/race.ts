/**
 * HaarLine: the race between the loop version and the array version.
 *
 * Python times both on the same photo and returns the two times. The bars then replay the race:
 * both grow at the same speed, the arrays bar stops at its share of the loops time, and the loops
 * bar runs on to the end. The loops lane takes between 0.6 and 4 seconds, whatever the real time.
 */

/** The longest the loops lane takes to fill, so a slow device does not wait forever */
export const LONGEST_MS = 4000;

/** How long the replay takes, and how far the arrays bar goes (the loops bar goes all the way) */
export function replayTimes(loopMs: number, arrayMs: number) {
  const loops = Math.min(LONGEST_MS, Math.max(600, loopMs));
  // At least 1%, so the arrays bar stays visible when it was a thousand times faster
  const share = Math.min(1, Math.max(0.01, arrayMs / Math.max(loopMs, 0.001)));
  return { loops, arrays: loops * share, share };
}

/** The line under the race: how many times faster the arrays were, and if every pixel matched */
export function verdict(
  loopMs: number,
  arrayMs: number,
  same: boolean,
  pixels: number,
) {
  const times = Math.round(loopMs / Math.max(arrayMs, 0.01));
  const check = same
    ? `and every one of the ${pixels.toLocaleString("en")} pixels matches.`
    : "but the pixels differ.";
  return `The arrays were ${times.toLocaleString("en")} times faster, ${check}`;
}

/** Grows a bar to `share` of its track over the given time. Resolves when it stops */
export function fill(
  bar: HTMLElement,
  share: number,
  ms: number,
  reduceMotion: boolean,
): Promise<void> {
  bar.style.transition = "none";
  bar.style.transform = "scaleX(0)";
  void bar.offsetWidth; // apply the empty bar before animating
  if (reduceMotion) {
    bar.style.transform = `scaleX(${share})`;
    return Promise.resolve();
  }
  bar.style.transition = `transform ${ms}ms linear`;
  bar.style.transform = `scaleX(${share})`;
  return new Promise((resolve) => setTimeout(resolve, ms));
}
