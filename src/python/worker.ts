/**
 * HaarLine: the Python worker.
 *
 * Starts Pyodide (Python 3.14 compiled to WebAssembly), installs NumPy, writes the haarline
 * package into Python's file system from the repository's own .py files, then runs each job the
 * page sends. OpenCV (11 MB) is installed only when it is first needed, for finding faces.
 * It all runs in a Web Worker, so the page stays responsive while Python works.
 */

import { loadPyodide, type PyodideAPI } from "pyodide";
import type { Detection, Pixels, Reply, Request } from "./protocol";

// The package's source files, bundled as text. Changing a .py file changes what the page runs.
const sources = import.meta.glob<string>("../../python/src/haarline/*.py", {
  query: "?raw",
  import: "default",
  eager: true,
});

const root = new URL(`${import.meta.env.BASE_URL}python/`, self.location.href);

// Called from JavaScript with the canvas bytes as a Uint8Array. Each returns plain values.
const GLUE = `
import json
from haarline.canvas import compare_rgba, detect_rgba, process_rgba

def run_apply(pixels, width, height, boxes, effect, target, setting):
    return process_rgba(pixels.to_py(), width, height, [tuple(b) for b in boxes.to_py()],
                        effect, target, setting)

def run_compare(pixels, width, height, boxes, effect, target, setting):
    return list(compare_rgba(pixels.to_py(), width, height, [tuple(b) for b in boxes.to_py()],
                             effect, target, setting))

def run_detect(pixels, width, height):
    return json.dumps(detect_rgba(pixels.to_py(), width, height))
`;

const post = (reply: Reply, transfer: Transferable[] = []) =>
  self.postMessage(reply, { transfer });

interface Runtime {
  numpy: string;
  opencv: string;
}

let runtime: Runtime;
let opencv: Promise<{ version: string; loadMs: number }> | null = null;

async function start(): Promise<PyodideAPI> {
  const started = performance.now();
  runtime = (await (await fetch(new URL("runtime.json", root))).json()) as Runtime;
  const python = await loadPyodide({ indexURL: new URL("pyodide/", root).href });
  await python.loadPackage(new URL(runtime.numpy, root).href, { messageCallback: () => {} });

  python.FS.mkdirTree("/home/pyodide/haarline");
  for (const [path, text] of Object.entries(sources)) {
    const name = path.split("/").pop() ?? "";
    python.FS.writeFile(`/home/pyodide/haarline/${name}`, text);
  }
  python.runPython(GLUE);

  const versions = python
    .runPython(
      "import sys, numpy, haarline; " +
        "[sys.version.split()[0], numpy.__version__, haarline.__version__]",
    )
    .toJs() as string[];
  post({
    kind: "ready",
    versions: {
      python: versions[0] ?? "",
      numpy: versions[1] ?? "",
      haarline: versions[2] ?? "",
    },
    startMs: performance.now() - started,
  });
  return python;
}

/** Installs OpenCV once. Later calls wait for the same install. */
function loadOpenCV(python: PyodideAPI) {
  opencv ??= (async () => {
    const started = performance.now();
    await python.loadPackage(new URL(runtime.opencv, root).href, { messageCallback: () => {} });
    const version = python.runPython("import cv2; cv2.__version__") as string;
    return { version, loadMs: performance.now() - started };
  })();
  return opencv;
}

/** The arguments every Python function starts with. */
const photoArgs = (photo: Pixels) => [new Uint8Array(photo.pixels), photo.width, photo.height];

const ready = start();
ready.catch((error: unknown) =>
  post({ kind: "failed", message: error instanceof Error ? error.message : String(error) }),
);

self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  const python = await ready;
  try {
    if (request.kind === "apply") {
      const { job } = request;
      const started = performance.now();
      const result = python.globals.get("run_apply")(
        ...photoArgs(job),
        job.boxes,
        job.effect,
        job.target,
        job.setting,
      );
      const bytes = (result.toJs() as Uint8Array).slice();
      result.destroy();
      const ms = performance.now() - started;
      post({ kind: "applied", id: request.id, pixels: bytes.buffer, ms }, [bytes.buffer]);
    } else if (request.kind === "compare") {
      const { job } = request;
      const result = python.globals.get("run_compare")(
        ...photoArgs(job),
        job.boxes,
        job.effect,
        job.target,
        job.setting,
      );
      const [loopMs, arrayMs, same] = result.toJs() as [number, number, boolean];
      result.destroy();
      post({ kind: "compared", id: request.id, loopMs, arrayMs, same });
    } else if (request.kind === "detect") {
      await loadOpenCV(python);
      const started = performance.now();
      const text = python.globals.get("run_detect")(...photoArgs(request.photo)) as string;
      const detection = JSON.parse(text) as Detection;
      post({ kind: "detected", id: request.id, detection, ms: performance.now() - started });
    } else {
      const { version, loadMs } = await loadOpenCV(python);
      post({ kind: "warmed", id: request.id, opencv: version, loadMs });
    }
  } catch (error) {
    // Python errors carry the whole traceback. The page shows only its last line.
    const text = error instanceof Error ? error.message : String(error);
    const lines = text.trim().split("\n");
    post({ kind: "error", id: request.id, message: lines[lines.length - 1] ?? text });
  }
};
