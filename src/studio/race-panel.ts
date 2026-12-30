/**
 * HaarLine: the race panel.
 *
 * The two lanes, their times, and the verdict. Python times the loop version and the array
 * version on a small copy of the photo, and the panel replays the race with the real times.
 */

import { t } from "../i18n";
import { fill, replayTimes, verdict } from "./race";

/** The two times Python measured, and whether both versions made the same pixels. */
export interface RaceResult {
  loopMs: number;
  arrayMs: number;
  same: boolean;
}

/** The race on the page: two lanes, two times, and a verdict. */
export class RacePanel {
  private readonly $: (id: string) => HTMLElement;

  constructor(
    doc: Document,
    private readonly reduceMotion: boolean,
  ) {
    this.$ = (id) => doc.getElementById(id)!;
  }

  /** Shows why the race cannot start yet. */
  refuse(): void {
    this.$("race-verdict").textContent = t().race.needBox;
  }

  /** Runs `time` and replays its result on `pixels` pixels. A failure is shown in the lanes. */
  async run(time: () => Promise<RaceResult>, pixels: number): Promise<void> {
    const loopsBar = this.$("lane-loops");
    const arraysBar = this.$("lane-arrays");
    const loopsTime = this.$("time-loops");
    const arraysTime = this.$("time-arrays");
    for (const bar of [loopsBar, arraysBar]) bar.style.transform = "scaleX(0)";
    loopsTime.textContent = arraysTime.textContent = t().race.running;
    this.$("race-verdict").textContent = "";
    try {
      const timed = await time();
      const replay = replayTimes(timed.loopMs, timed.arrayMs);
      loopsTime.textContent = arraysTime.textContent = "";
      await Promise.all([
        fill(arraysBar, replay.share, replay.arrays, this.reduceMotion).then(
          () => {
            arraysTime.textContent = t().ms(timed.arrayMs, 1);
          },
        ),
        fill(loopsBar, 1, replay.loops, this.reduceMotion).then(() => {
          loopsTime.textContent = t().ms(timed.loopMs);
        }),
      ]);
      this.$("race-verdict").textContent = verdict(
        timed.loopMs,
        timed.arrayMs,
        timed.same,
        pixels,
      );
    } catch (error) {
      loopsTime.textContent =
        error instanceof Error ? error.message : String(error);
      arraysTime.textContent = "";
    }
  }
}
