// @vitest-environment happy-dom
/**
 * HaarLine: page tests.
 *
 * Runs the whole studio on the real index.html, with a fake Python in place of the worker, and
 * checks what a visitor sees: the search, the boxes, the effect call, and the controls.
 */

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startApp } from "../src/app";
import type { Python } from "../src/python/client";
import type { Detection, Job } from "../src/python/protocol";
import type { Photo } from "../src/studio/photo";

// happy-dom has no ImageData, which the studio uses for the result.
class FakeImageData {
  constructor(
    public data: Uint8ClampedArray,
    public width: number,
    public height: number,
  ) {}
}
vi.stubGlobal("ImageData", FakeImageData);

const html = readFileSync("index.html", "utf8");
// The page without its script tag: the test starts the studio itself, with a fake Python.
const body = html
  .slice(html.indexOf("<body>") + 6, html.indexOf("</body>"))
  .replace(/<script[\s\S]*?<\/script>/g, "");

const photoOf = (name: string): Photo => ({
  width: 40,
  height: 60,
  name,
  pixels: new FakeImageData(
    new Uint8ClampedArray(40 * 60 * 4),
    40,
    60,
  ) as unknown as ImageData,
});

const flush = async (times = 30) => {
  for (let i = 0; i < times; i++)
    await new Promise((resolve) => setTimeout(resolve, 0));
};

function fakePython(detections: Detection[]) {
  const applied: Job[] = [];
  const python: Python = {
    ready: Promise.resolve({
      versions: { python: "3.14.2", numpy: "2.4.6", haarline: "1.0.0" },
      startMs: 1000,
    }),
    warm: async () => ({ opencv: "4.11.0", loadMs: 500 }),
    detect: async () => ({ detection: detections.shift()!, ms: 120 }),
    apply: async (job) => {
      applied.push(job);
      return {
        pixels: new Uint8ClampedArray(job.width * job.height * 4),
        ms: 42,
      };
    },
    compare: async () => ({ loopMs: 800, arrayMs: 5, same: true }),
  };
  return { python, applied };
}

const $ = (id: string) => document.getElementById(id)!;
const text = (id: string) => $(id).textContent ?? "";

describe("the studio", () => {
  beforeEach(() => {
    document.body.innerHTML = body;
  });

  async function start(detections: Detection[]) {
    const fake = fakePython(detections);
    startApp({
      doc: document,
      python: fake.python,
      loadPhoto: async (_blob, name) => photoOf(name),
      fetchBlob: async () => new Blob(),
      base: "/",
      reduceMotion: true,
    });
    await flush();
    return fake;
  }

  it("finds the face in the first sample and applies the effect around it", async () => {
    const { applied } = await start([
      {
        boxes: [[10, 12, 18, 18]],
        cascade: "haarcascade_frontalcatface_extended.xml",
        attempts: [
          ["haarcascade_frontalcatface.xml", 0, 0, 88],
          ["haarcascade_frontalcatface_extended.xml", 1, 8, 82],
          ["haarcascade_frontalface_default.xml", 0, 0, 71],
          ["haarcascade_profileface.xml", 0, 0, 90],
        ],
      },
    ]);
    const rows = [...document.querySelectorAll(".cascade")].map(
      (row) => row.className,
    );
    expect(rows).toEqual([
      "cascade is-none",
      "cascade is-found",
      "cascade is-none",
      "cascade is-none",
    ]);
    expect(text("found")).toBe(
      "The cat face, extended cascade found a face with the most hits (8). Drag a box to adjust it.",
    );
    expect(document.querySelectorAll(".box.is-found")).toHaveLength(1);
    expect(applied.at(-1)).toMatchObject({
      boxes: [[10, 12, 18, 18]],
      effect: "blur",
    });
    expect(text("code")).toContain('apply_effect(image, mask, "blur", 41)');
    expect(text("status")).toContain(
      "OpenCV 4.11.0 · apply_effect ran in 42 ms",
    );
    expect(($("download") as HTMLButtonElement).disabled).toBe(false);
  });

  it("asks for a box when no cascade finds a face in an uploaded photo", async () => {
    const found = {
      boxes: [[1, 1, 9, 9]],
      cascade: "x",
      attempts: [],
    } as Detection;
    const none: Detection = { boxes: [], cascade: null, attempts: [] };
    await start([found, none]);
    const input = $("upload") as HTMLInputElement;
    Object.defineProperty(input, "files", {
      value: [new File(["x"], "cat.png")],
    });
    input.dispatchEvent(new Event("change"));
    await flush();
    expect(text("found")).toContain("No cascade found a face");
    expect(document.querySelectorAll(".box.is-suggested")).toHaveLength(1);
    expect(
      document.querySelector('input[name="sample"]:checked') as Element | null,
    ).toBeNull();
  });

  it("removes a box with the Delete key and stops changing the photo", async () => {
    await start([{ boxes: [[10, 12, 18, 18]], cascade: "x", attempts: [] }]);
    const box = document.querySelector<HTMLElement>(".box")!;
    box.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Delete", bubbles: true }),
    );
    await flush();
    expect(document.querySelectorAll(".box")).toHaveLength(0);
    expect(($("download") as HTMLButtonElement).disabled).toBe(true);
  });

  it("sends the chosen effect and setting to Python", async () => {
    const { applied } = await start([
      { boxes: [[10, 12, 18, 18]], cascade: "x", attempts: [] },
    ]);
    const pixelate = document.querySelector<HTMLInputElement>(
      'input[value="pixelate"]',
    )!;
    pixelate.checked = true;
    pixelate.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(applied.at(-1)).toMatchObject({ effect: "pixelate", setting: 24 });
    expect(text("setting-label")).toBe("Block size");
    const face = document.querySelector<HTMLInputElement>(
      'input[value="inside"]',
    )!;
    face.checked = true;
    face.dispatchEvent(new Event("change", { bubbles: true }));
    await flush();
    expect(applied.at(-1)).toMatchObject({ target: "inside" });
  });

  it("links the notebook in Colab and the source", () => {
    expect(html).toContain(
      "colab.research.google.com/github/nitzanm23/haarline/blob/main/notebook/haarline.ipynb",
    );
    expect(html).toContain("https://github.com/nitzanm23/haarline");
  });
});
