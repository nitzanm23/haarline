/**
 * HaarLine: the photo on screen.
 *
 * Two canvases sit on top of each other: the result underneath, the original on top, cut off at
 * the before and after line. The boxes are elements over the canvases, so they can be focused,
 * moved and removed with the keyboard as well as with the pointer.
 */

import { t } from "../i18n";
import {
  type Box,
  type Size,
  boxFromCorners,
  moveBox,
  resizeBox,
  toImagePoint,
} from "./geometry";

/** How far one arrow key press moves or resizes a box, in image pixels. */
const KEY_STEP = 8;

type Drag =
  | { kind: "draw"; start: { x: number; y: number } }
  | { kind: "move"; index: number; start: { x: number; y: number }; box: Box }
  | { kind: "resize"; index: number; start: { x: number; y: number }; box: Box }
  | { kind: "split" };

export interface StageEvents {
  /** The boxes changed. `done` is false while a drag is still going. */
  onBoxes(boxes: Box[], done: boolean): void;
  onSplit(percent: number): void;
  /** The pointer moved over the photo (in image pixels), or left it. */
  onPointer?(point: { x: number; y: number } | null): void;
}

/** How a new set of boxes arrives: drawn by hand, found by OpenCV, or suggested. */
export type BoxLook = "plain" | "found" | "suggested";

/** The photo on screen: the result, the original above it up to the line, and the face boxes. */
export class Stage {
  size: Size = { width: 1, height: 1 };
  private boxes: Box[] = [];
  private drag: Drag | null = null;

  constructor(
    private frame: HTMLElement,
    private after: HTMLCanvasElement,
    private before: HTMLCanvasElement,
    private layer: HTMLElement,
    private events: StageEvents,
  ) {
    frame.addEventListener("pointerdown", (event) => this.pointerDown(event));
    frame.addEventListener("pointermove", (event) => this.pointerMove(event));
    frame.addEventListener("pointerup", (event) => this.pointerUp(event));
    frame.addEventListener("pointercancel", (event) => this.pointerUp(event));
    frame.addEventListener("pointerleave", () => this.events.onPointer?.(null));
    layer.addEventListener("keydown", (event) => this.keyDown(event));
    layer.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>(
        ".box-remove",
      );
      if (button)
        this.remove(Number(button.parentElement?.dataset.index ?? -1));
    });
  }

  /** Shows a new photo. The result starts as a copy of it until Python answers. */
  show(pixels: ImageData) {
    this.size = { width: pixels.width, height: pixels.height };
    for (const canvas of [this.after, this.before]) {
      canvas.width = pixels.width;
      canvas.height = pixels.height;
      canvas.getContext("2d")?.putImageData(pixels, 0, 0);
    }
    this.frame.style.setProperty(
      "--ratio",
      `${pixels.width} / ${pixels.height}`,
    );
    this.frame.style.setProperty(
      "--ratio-n",
      String(pixels.width / pixels.height),
    );
  }

  showResult(pixels: ImageData) {
    this.after.getContext("2d")?.putImageData(pixels, 0, 0);
  }

  setSplit(percent: number) {
    this.frame.style.setProperty("--split", `${percent}%`);
  }

  setBoxes(boxes: Box[], look: BoxLook = "plain") {
    this.boxes = boxes;
    this.layer.replaceChildren();
    this.drawBoxes();
    for (const element of this.layer.children)
      element.classList.add(`is-${look}`);
  }

  get current(): Box[] {
    return this.boxes;
  }

  private remove(index: number) {
    if (!this.boxes[index]) return;
    this.boxes = this.boxes.filter((_, i) => i !== index);
    this.layer.replaceChildren();
    this.drawBoxes();
    this.events.onBoxes(this.boxes, true);
    (this.layer.lastElementChild as HTMLElement | null)?.focus();
  }

  private drawBoxes() {
    const { width, height } = this.size;
    // Reuse the elements, so a box being dragged or focused stays the same element.
    while (this.layer.children.length > this.boxes.length)
      this.layer.lastElementChild?.remove();
    this.boxes.forEach((box, index) => {
      let element = this.layer.children[index] as HTMLElement | undefined;
      if (!element) {
        element = document.createElement("div");
        element.className = "box";
        element.tabIndex = 0;
        element.setAttribute("role", "group");
        element.dataset.index = String(index);
        element.innerHTML = `<span class="box-handle"></span>
          <button type="button" class="box-remove" tabindex="-1">×</button>`;
        element.lastElementChild?.setAttribute(
          "aria-label",
          t().box.remove(index + 1),
        );
        this.layer.append(element);
      }
      element.style.left = `${(box.x / width) * 100}%`;
      element.style.top = `${(box.y / height) * 100}%`;
      element.style.width = `${(box.width / width) * 100}%`;
      element.style.height = `${(box.height / height) * 100}%`;
      element.setAttribute(
        "aria-label",
        t().box.label(index + 1, box.width, box.height, box.x, box.y),
      );
    });
  }

  private point(event: PointerEvent) {
    return toImagePoint(
      event.clientX,
      event.clientY,
      this.frame.getBoundingClientRect(),
      this.size,
    );
  }

  private pointerDown(event: PointerEvent) {
    const target = event.target as HTMLElement;
    if (event.button !== 0 || target.closest(".box-remove")) return;
    const start = this.point(event);
    const boxElement = target.closest<HTMLElement>(".box");
    const index = Number(boxElement?.dataset.index ?? -1);
    const box = this.boxes[index];

    if (target.closest(".split-grip")) this.drag = { kind: "split" };
    else if (box && target.classList.contains("box-handle"))
      this.drag = { kind: "resize", index, start, box };
    else if (box) this.drag = { kind: "move", index, start, box };
    else this.drag = { kind: "draw", start };

    this.frame.setPointerCapture(event.pointerId);
    this.frame.classList.add("is-dragging");
    event.preventDefault();
  }

  private pointerMove(event: PointerEvent) {
    const now = this.point(event);
    const drag = this.drag;
    if (!drag) {
      this.events.onPointer?.(now);
      return;
    }
    if (drag.kind === "split") {
      this.events.onSplit(Math.round((now.x / this.size.width) * 100));
      return;
    }
    if (drag.kind === "draw") {
      // A click without a real drag should not replace the boxes with a tiny one.
      if (Math.hypot(now.x - drag.start.x, now.y - drag.start.y) < 6) return;
      this.boxes = [boxFromCorners(drag.start, now, this.size)];
    } else {
      const dx = now.x - drag.start.x;
      const dy = now.y - drag.start.y;
      const changed =
        drag.kind === "move"
          ? moveBox(drag.box, dx, dy, this.size)
          : resizeBox(drag.box, dx, dy, this.size);
      this.boxes = this.boxes.map((box, i) =>
        i === drag.index ? changed : box,
      );
    }
    this.drawBoxes();
    this.events.onBoxes(this.boxes, false);
  }

  private pointerUp(event: PointerEvent) {
    if (!this.drag) return;
    const wasSplit = this.drag.kind === "split";
    this.drag = null;
    this.frame.classList.remove("is-dragging");
    if (this.frame.hasPointerCapture(event.pointerId))
      this.frame.releasePointerCapture(event.pointerId);
    if (!wasSplit) this.events.onBoxes(this.boxes, true);
  }

  private keyDown(event: KeyboardEvent) {
    const element = (event.target as HTMLElement).closest<HTMLElement>(".box");
    const index = Number(element?.dataset.index ?? -1);
    const box = this.boxes[index];
    if (!box) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      this.remove(index);
      return;
    }
    const step = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    const [dx, dy] = step as [number, number];
    const changed = event.shiftKey
      ? resizeBox(box, dx, dy, this.size)
      : moveBox(box, dx, dy, this.size);
    this.boxes = this.boxes.map((b, i) => (i === index ? changed : b));
    this.drawBoxes();
    this.events.onBoxes(this.boxes, true);
  }
}
