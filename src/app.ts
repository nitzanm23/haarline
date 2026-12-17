/**
 * HaarLine: the studio.
 *
 * Loads a photo, asks Python to find the faces with OpenCV, and sends a job to Python whenever the
 * photo, the boxes, the target, the effect or its setting changes. Only one effect job runs at a
 * time. Changes made while it runs are merged into the next one, so a dragged slider never builds
 * a queue.
 *
 * Everything the studio needs from outside (Python, decoding photos, fetching files) comes in
 * through AppDeps, so the page tests can run it with fakes.
 */

import type { Python } from "./python/client";
import type { Effect, Job, Target } from "./python/protocol";
import samples from "./samples.json";
import { Camera } from "./studio/camera";
import {
  CascadeList,
  resultRows,
  summary,
  waitingRows,
} from "./studio/cascades";
import { pythonCall } from "./studio/code";
import {
  type Box,
  centerBox,
  fromTuple,
  scaleBox,
  toTuple,
} from "./studio/geometry";
import { Loupe } from "./studio/loupe";
import { type Photo, downloadName, shrink } from "./studio/photo";
import { fill, replayTimes, verdict } from "./studio/race";
import { EFFECTS, effectInfo, settingText } from "./studio/settings";
import { Stage } from "./studio/stage";

export interface AppDeps {
  doc: Document;
  python: Python;
  loadPhoto(source: Blob, name: string): Promise<Photo>;
  fetchBlob(url: string): Promise<Blob>;
  /** The base URL the site is served from, such as /haarline/ */
  base: string;
  reduceMotion: boolean;
}

/** The size of the photo copy the loop version is timed on */
const RACE_SIDE = 320;

/** Starts the studio with its page, its Python and its photo loader, passed in for the tests */
export function startApp({
  doc,
  python,
  loadPhoto,
  fetchBlob,
  base,
  reduceMotion,
}: AppDeps) {
  const $ = <T extends HTMLElement>(id: string) => doc.getElementById(id) as T;

  const statusLine = $<HTMLParagraphElement>("status");
  const foundNote = $<HTMLParagraphElement>("found");
  const detectButton = $<HTMLButtonElement>("detect");
  const raceButton = $<HTMLButtonElement>("race");
  const download = $<HTMLButtonElement>("download");
  const settingBox = $<HTMLDivElement>("setting");
  const settingLabel = $<HTMLLabelElement>("setting-label");
  const settingInput = $<HTMLInputElement>("setting-value");
  const settingOut = $<HTMLOutputElement>("setting-out");
  const splitInput = $<HTMLInputElement>("split-value");
  const splitOut = $<HTMLOutputElement>("split-out");
  const loupeToggle = $<HTMLButtonElement>("loupe-toggle");
  const hunt = $<HTMLDivElement>("hunt");
  const code = $<HTMLElement>("code").firstElementChild as HTMLElement;
  const samplesBox = $<HTMLDivElement>("samples");
  const cascades = new CascadeList($<HTMLOListElement>("cascades"));

  // --- State ---
  let photo: Photo | null = null;
  let result: ImageData | null = null;
  let target: Target = "outside";
  let effect: Effect = "blur";
  let split = 50;
  let versions = "";
  let opencvReady = false;
  let searchWaiting = false;
  const settings = new Map(
    EFFECTS.map((info) => [info.effect, info.setting?.start ?? 0]),
  );
  const settingFor = (e: Effect) =>
    effectInfo(e).setting ? (settings.get(e) ?? null) : null;

  const setStatus = (text: string, error = false) => {
    statusLine.textContent = text;
    statusLine.classList.toggle("is-error", error);
  };

  // --- Stage ---
  const stage = new Stage(
    $("frame"),
    $<HTMLCanvasElement>("after"),
    $<HTMLCanvasElement>("before"),
    $("boxes"),
    {
      onBoxes(_boxes, done) {
        if (done) void run();
      },
      onSplit: (percent) => setSplit(percent),
      onPointer: (point) => showLoupe(point),
    },
  );

  function setSplit(percent: number) {
    split = Math.min(100, Math.max(0, percent));
    splitInput.value = String(split);
    splitOut.textContent = `${split}%`;
    stage.setSplit(split);
  }
  splitInput.addEventListener("input", () =>
    setSplit(Number(splitInput.value)),
  );
  setSplit(50);

  // --- Effects in Python ---
  const copyPixels = (source: Photo) => source.pixels.data.slice().buffer;

  const makeJob = (
    source: Photo,
    boxes: Box[],
    setting: number | null,
  ): Job => ({
    width: source.width,
    height: source.height,
    // A copy, since the buffer moves to the worker and the original is still shown
    pixels: copyPixels(source),
    boxes: boxes.map(toTuple),
    effect,
    target,
    setting,
  });

  let running = false;
  let again = false;

  /** Sends the current state to Python, or marks it to be sent when the running job ends */
  async function run() {
    const boxes = stage.current;
    if (!photo) return;
    if (boxes.length === 0) {
      result = null;
      stage.show(photo.pixels);
      download.disabled = true;
      return;
    }
    if (running) {
      again = true;
      return;
    }
    running = true;
    const source = photo;
    const setting = settingFor(effect);
    const call = pythonCall(boxes, target, effect, setting);
    try {
      const applied = await python.apply(makeJob(source, boxes, setting));
      if (source === photo) {
        result = new ImageData(applied.pixels, source.width, source.height);
        stage.showResult(result);
        code.textContent = call;
        setStatus(
          `${versions} · apply_effect ran in ${Math.round(applied.ms)} ms`,
        );
        download.disabled = false;
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), true);
    } finally {
      running = false;
      if (again) {
        again = false;
        void run();
      }
    }
  }

  // --- Faces ---
  async function findFaces() {
    const source = photo;
    if (!source) return;
    if (!opencvReady) {
      searchWaiting = true;
      return;
    }
    searchWaiting = false;
    detectButton.disabled = true;
    hunt.hidden = false;
    stage.setBoxes([]);
    cascades.render(waitingRows("searching"));
    foundNote.textContent = "";
    try {
      const { detection, ms } = await python.detect({
        width: source.width,
        height: source.height,
        pixels: copyPixels(source),
      });
      if (source !== photo) return;
      hunt.hidden = true;
      await cascades.reveal(
        resultRows(detection.attempts, detection.cascade),
        reduceMotion ? 0 : 140,
      );
      if (source !== photo) return;
      const faces = detection.boxes.map(fromTuple);
      if (faces.length) stage.setBoxes(faces, "found");
      else stage.setBoxes([centerBox(source)], "suggested");
      const chosen = detection.attempts.find(
        ([cascade]) => cascade === detection.cascade,
      );
      foundNote.textContent = summary(
        faces.length,
        detection.cascade,
        chosen?.[2],
      );
      setStatus(`${versions} · detect_faces ran in ${Math.round(ms)} ms`);
      await run();
    } catch (error) {
      hunt.hidden = true;
      cascades.render(waitingRows("waiting"));
      foundNote.textContent =
        error instanceof Error ? error.message : String(error);
    } finally {
      detectButton.disabled = !opencvReady;
    }
  }
  detectButton.addEventListener("click", () => void findFaces());

  $<HTMLButtonElement>("add-box").addEventListener("click", () => {
    if (!photo) return;
    const box = centerBox(photo);
    // Each new box steps down and right a little, so boxes added in a row do not cover each other
    const step = (stage.current.length % 4) * Math.round(box.width / 6);
    stage.setBoxes([
      ...stage.current,
      { ...box, x: box.x + step, y: box.y + step },
    ]);
    void run();
  });

  // --- Photos ---
  async function usePhoto(next: Photo) {
    photo = next;
    result = null;
    stage.show(next.pixels);
    stage.setBoxes([]);
    download.disabled = true;
    await findFaces();
  }

  for (const [index, sample] of samples.entries()) {
    const label = doc.createElement("label");
    label.className = "sample";
    label.innerHTML = `<input type="radio" name="sample" value="${sample.id}" />
      <img src="${base}samples/${sample.id}-thumb.webp" alt="" width="80" height="80"
        loading="${index === 0 ? "eager" : "lazy"}" />
      <span>${sample.label}</span>`;
    samplesBox.append(label);
  }

  async function useSample(id: string) {
    const sample = samples.find((s) => s.id === id) ?? samples[0]!;
    const radio = samplesBox.querySelector<HTMLInputElement>(
      `input[value="${sample.id}"]`,
    );
    if (radio) radio.checked = true;
    const blob = await fetchBlob(`${base}samples/${sample.id}.webp`);
    await usePhoto(await loadPhoto(blob, sample.id));
  }

  samplesBox.addEventListener("change", (event) => {
    void useSample((event.target as HTMLInputElement).value);
  });

  const clearSamples = () => {
    for (const radio of samplesBox.querySelectorAll("input"))
      radio.checked = false;
  };

  async function openFile(file: Blob, name: string) {
    try {
      const next = await loadPhoto(file, name);
      clearSamples();
      await usePhoto(next);
    } catch {
      foundNote.textContent =
        "That file could not be opened as a photo. Try a JPEG, PNG or WebP.";
    }
  }

  $<HTMLInputElement>("upload").addEventListener("change", (event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) void openFile(file, file.name);
    input.value = "";
  });

  // --- Camera ---
  const cameraButton = $<HTMLButtonElement>("camera-open");
  const camera = new Camera(
    $<HTMLDialogElement>("camera"),
    $<HTMLVideoElement>("camera-video"),
    $("camera-note"),
    $<HTMLButtonElement>("camera-shoot"),
  );
  cameraButton.hidden = !Camera.supported();
  cameraButton.addEventListener("click", () => void camera.open());
  $<HTMLButtonElement>("camera-cancel").addEventListener("click", () =>
    camera.close(),
  );
  $<HTMLButtonElement>("camera-shoot").addEventListener("click", async () => {
    const shot = await camera.capture();
    camera.close();
    if (shot) await openFile(shot, "camera");
  });

  // --- Target and effect ---
  $("target").addEventListener("change", (event) => {
    target = (event.target as HTMLInputElement).value as Target;
    void run();
  });

  const effectsBox = $<HTMLDivElement>("effects");
  for (const info of EFFECTS) {
    const label = doc.createElement("label");
    label.innerHTML = `<input type="radio" name="effect" value="${info.effect}"
      ${info.effect === effect ? "checked" : ""} /><span>${info.label}</span>`;
    effectsBox.append(label);
  }

  function showSetting() {
    const info = effectInfo(effect).setting;
    settingBox.hidden = !info;
    if (!info) return;
    const value = settings.get(effect) ?? info.start;
    settingLabel.textContent = info.label;
    settingInput.min = String(info.min);
    settingInput.max = String(info.max);
    settingInput.step = String(info.step);
    settingInput.value = String(value);
    settingOut.textContent = settingText(effect, value);
  }

  effectsBox.addEventListener("change", (event) => {
    effect = (event.target as HTMLInputElement).value as Effect;
    showSetting();
    void run();
  });

  settingInput.addEventListener("input", () => {
    const value = Number(settingInput.value);
    settings.set(effect, value);
    settingOut.textContent = settingText(effect, value);
    void run();
  });
  showSetting();

  // --- Loupe ---
  const loupe = new Loupe(
    $("loupe"),
    $<HTMLCanvasElement>("loupe-canvas"),
    $("loupe-text"),
  );
  loupeToggle.addEventListener("click", () => {
    const on = loupeToggle.getAttribute("aria-pressed") !== "true";
    loupeToggle.setAttribute("aria-pressed", String(on));
    if (!on) loupe.hide();
  });

  function showLoupe(point: { x: number; y: number } | null) {
    if (
      !point ||
      !photo ||
      loupeToggle.getAttribute("aria-pressed") !== "true"
    ) {
      loupe.hide();
      return;
    }
    const x = Math.min(photo.width - 1, Math.floor(point.x));
    const y = Math.min(photo.height - 1, Math.floor(point.y));
    const inside = stage.current.some(
      (b) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height,
    );
    loupe.show({
      x,
      y,
      beforeCanvas: $<HTMLCanvasElement>("before"),
      afterCanvas: $<HTMLCanvasElement>("after"),
      before: photo.pixels,
      after: result ?? photo.pixels,
      effect,
      setting: settingFor(effect),
      changed: result !== null && (target === "inside") === inside,
    });
  }

  // --- Download ---
  download.addEventListener("click", () => {
    $<HTMLCanvasElement>("after").toBlob((blob) => {
      if (!blob || !photo) return;
      const link = doc.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = downloadName(photo.name, effect);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, "image/png");
  });

  // --- Loops or arrays ---
  raceButton.addEventListener("click", async () => {
    if (!photo || stage.current.length === 0) {
      $("race-verdict").textContent =
        "Find a face or draw a box first, so there is work to time.";
      return;
    }
    raceButton.disabled = true;
    const loopsBar = $("lane-loops");
    const arraysBar = $("lane-arrays");
    const loopsTime = $("time-loops");
    const arraysTime = $("time-arrays");
    for (const bar of [loopsBar, arraysBar]) bar.style.transform = "scaleX(0)";
    loopsTime.textContent = arraysTime.textContent = "Running…";
    $("race-verdict").textContent = "";
    const small = shrink(photo, RACE_SIDE);
    const smallBoxes = stage.current.map((box) => scaleBox(box, photo!, small));
    try {
      const timed = await python.compare(
        makeJob(small, smallBoxes, settingFor(effect)),
      );
      const replay = replayTimes(timed.loopMs, timed.arrayMs);
      loopsTime.textContent = arraysTime.textContent = "";
      await Promise.all([
        fill(arraysBar, replay.share, replay.arrays, reduceMotion).then(() => {
          arraysTime.textContent = `${timed.arrayMs.toFixed(1)} ms`;
        }),
        fill(loopsBar, 1, replay.loops, reduceMotion).then(() => {
          loopsTime.textContent = `${Math.round(timed.loopMs).toLocaleString("en")} ms`;
        }),
      ]);
      $("race-verdict").textContent = verdict(
        timed.loopMs,
        timed.arrayMs,
        timed.same,
        small.width * small.height,
      );
    } catch (error) {
      loopsTime.textContent =
        error instanceof Error ? error.message : String(error);
      arraysTime.textContent = "";
    } finally {
      raceButton.disabled = false;
    }
  });

  // --- Start ---
  for (const year of doc.querySelectorAll("[data-year]"))
    year.textContent = String(new Date().getFullYear());

  python.ready.then(
    async (ready) => {
      const { python: py, numpy, haarline } = ready.versions;
      versions = `Python ${py} · NumPy ${numpy} · haarline ${haarline}`;
      raceButton.disabled = false;
      setStatus(
        `${versions} · loading OpenCV for face detection (11 MB, once)…`,
      );
      try {
        const warmed = await python.warm();
        opencvReady = true;
        versions = `Python ${py} · NumPy ${numpy} · OpenCV ${warmed.opencv}`;
        setStatus(`${versions} · ready`);
        detectButton.disabled = false;
        if (searchWaiting) await findFaces();
      } catch (error) {
        setStatus(
          `OpenCV could not load: ${error instanceof Error ? error.message : error}`,
          true,
        );
      }
    },
    (error: Error) =>
      setStatus(`Python could not start: ${error.message}`, true),
  );

  const first = useSample(samples[0]!.id);
  return { stage, first };
}
