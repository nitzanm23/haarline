/**
 * HaarLine: Pyodide tests.
 *
 * Runs the haarline package inside Pyodide, in Node, the way the page's worker does: the same
 * Pyodide files, the same NumPy and OpenCV builds, and the package's .py files written into
 * Python's file system. Needs public/python/ (npm test prepares it first).
 */

import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { loadPyodide, type PyodideAPI } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { PythonClient, type WorkerLike } from "../src/python/client";
import type { Reply, Request } from "../src/python/protocol";
import samples from "../src/samples.json";

let python: PyodideAPI;

beforeAll(async () => {
  const runtime = JSON.parse(
    readFileSync("public/python/runtime.json", "utf8"),
  ) as {
    numpy: string;
    opencv: string;
  };
  python = await loadPyodide({
    indexURL: resolve("public/python/pyodide") + "/",
  });
  await python.loadPackage(resolve("public/python", runtime.numpy), {
    messageCallback: () => {},
  });
  python.FS.mkdirTree("/home/pyodide/haarline");
  for (const name of readdirSync("python/src/haarline").filter((f) =>
    f.endsWith(".py"),
  ))
    python.FS.writeFile(
      `/home/pyodide/haarline/${name}`,
      readFileSync(`python/src/haarline/${name}`, "utf8"),
    );
  // Loaded last, so the first test can check the package works without it.
  python.globals.set("opencv_wheel", resolve("public/python", runtime.opencv));
}, 120_000);

describe("haarline in Pyodide", () => {
  it("imports without OpenCV or Pillow", () => {
    expect(python.runPython("import haarline; haarline.__version__")).toBe(
      "1.0.0",
    );
    expect(python.runPython("import sys; 'cv2' in sys.modules")).toBe(false);
  });

  it("changes only the pixels outside the box, and gives back opaque RGBA", () => {
    // A 4 x 2 image of gray 100, with a box over its left half.
    python.globals.set("pixels", new Uint8Array(4 * 2 * 4).fill(100));
    const out = python
      .runPython(
        `from haarline.canvas import process_rgba
process_rgba(pixels.to_py(), 4, 2, [(0, 0, 2, 2)], "negative", "outside")`,
      )
      .toJs() as Uint8Array;
    const pixel = (x: number, y: number) =>
      Array.from(out.slice((y * 4 + x) * 4, (y * 4 + x) * 4 + 4));
    expect(pixel(0, 0)).toEqual([100, 100, 100, 255]);
    expect(pixel(3, 1)).toEqual([155, 155, 155, 255]);
  });

  it("times the loops against the arrays and finds the same pixels", () => {
    python.globals.set(
      "pixels",
      new Uint8Array(24 * 16 * 4).map((_, i) => (i * 37) % 256),
    );
    const [loopMs, arrayMs, same] = python
      .runPython(
        `from haarline.canvas import compare_rgba
list(compare_rgba(pixels.to_py(), 24, 16, [(4, 4, 8, 8)], "blur", "outside", 5))`,
      )
      .toJs() as [number, number, boolean];
    expect(same).toBe(true);
    expect(loopMs).toBeGreaterThan(arrayMs);
  });

  it("finds one face in every sample, with the right kind of cascade", async () => {
    const expected: Record<string, string> = {
      dog: "haarcascade_frontalcatface_extended.xml",
      cat: "haarcascade_frontalcatface.xml",
      person: "haarcascade_frontalface_default.xml",
      astronaut: "haarcascade_frontalface_default.xml",
    };
    const wheel = python.globals.get("opencv_wheel") as string;
    await python.loadPackage(wheel, { messageCallback: () => {} });
    for (const sample of samples) {
      python.FS.writeFile(
        "/tmp/sample.webp",
        readFileSync(`public/samples/${sample.id}.webp`),
      );
      const found = JSON.parse(
        python.runPython(`
import json, cv2, numpy as np
from haarline.canvas import detect_rgba
rgba = cv2.cvtColor(cv2.imread("/tmp/sample.webp"), cv2.COLOR_BGR2RGBA)
json.dumps(detect_rgba(rgba.tobytes(), rgba.shape[1], rgba.shape[0]))`) as string,
      ) as { boxes: number[][]; cascade: string; attempts: unknown[] };
      expect(found.boxes, sample.id).toHaveLength(1);
      expect(found.attempts, sample.id).toHaveLength(4);
      // A person must never be called a cat, or a cat a person.
      expect(found.cascade, sample.id).toBe(expected[sample.id]);
    }
  }, 120_000);
});

describe("the page's client", () => {
  it("matches each answer to its request and reports Python errors", async () => {
    const sent: Request[] = [];
    const worker: WorkerLike = {
      postMessage: (m) => sent.push(m),
      onmessage: null,
    };
    const client = new PythonClient(worker);
    const reply = (data: Reply) =>
      worker.onmessage?.({ data } as MessageEvent<Reply>);
    reply({
      kind: "ready",
      versions: { python: "3", numpy: "2", haarline: "1" },
      startMs: 5,
    });
    await expect(client.ready).resolves.toMatchObject({ startMs: 5 });

    const job = {
      width: 1,
      height: 1,
      pixels: new ArrayBuffer(4),
      boxes: [],
      effect: "negative" as const,
      target: "inside" as const,
      setting: null,
    };
    const applied = client.apply(job);
    const compared = client.compare({ ...job, pixels: new ArrayBuffer(4) });
    const detected = client.detect({
      width: 1,
      height: 1,
      pixels: new ArrayBuffer(4),
    });
    const warmed = client.warm();
    const detection = { boxes: [], cascade: null, attempts: [] };
    reply({ kind: "warmed", id: sent[3]!.id, opencv: "4.11.0", loadMs: 9 });
    reply({ kind: "detected", id: sent[2]!.id, detection, ms: 3 });
    reply({
      kind: "compared",
      id: sent[1]!.id,
      loopMs: 9,
      arrayMs: 1,
      same: true,
    });
    reply({
      kind: "error",
      id: sent[0]!.id,
      message: "ValueError: Select a region first.",
    });
    await expect(warmed).resolves.toEqual({ opencv: "4.11.0", loadMs: 9 });
    await expect(detected).resolves.toEqual({ detection, ms: 3 });
    await expect(compared).resolves.toMatchObject({ same: true });
    await expect(applied).rejects.toThrow("Select a region first");
  });
});
