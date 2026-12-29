"""The bridge to the website, where the browser hands over a canvas's pixels.

A canvas stores four bytes per pixel: red, green, blue, and alpha. The effects work on three,
so the alpha byte is dropped on the way in and set back to fully opaque on the way out.
"""

from __future__ import annotations

import time
from typing import TypedDict

import numpy as np

from .filters import Effect, Image, apply_effect, check_image
from .reference import apply_effect_loops
from .regions import Box, Mask, Target, target_mask


def _unpack(
    pixels: bytes | bytearray | memoryview,
    width: int,
    height: int,
    boxes: list[tuple[int, int, int, int]],
    target: Target,
) -> tuple[Image, Mask]:
    rgba = np.frombuffer(pixels, dtype=np.uint8)
    if rgba.size != width * height * 4:
        raise ValueError("The pixel data does not match the width and height.")
    image = np.ascontiguousarray(rgba.reshape(height, width, 4)[..., :3])
    return image, target_mask(image.shape, [Box(*box) for box in boxes], target)


def process_rgba(
    pixels: bytes | bytearray | memoryview,
    width: int,
    height: int,
    boxes: list[tuple[int, int, int, int]],
    effect: Effect,
    target: Target,
    setting: int | None = None,
) -> bytes:
    """Apply an effect to canvas pixels and return them in the same RGBA layout."""
    image, mask = _unpack(pixels, width, height, boxes, target)
    result = apply_effect(image, mask, effect, setting)
    alpha = np.full((height, width, 1), 255, dtype=np.uint8)
    return np.concatenate([result, alpha], axis=2).tobytes()


def compare_rgba(
    pixels: bytes | bytearray | memoryview,
    width: int,
    height: int,
    boxes: list[tuple[int, int, int, int]],
    effect: Effect,
    target: Target,
    setting: int | None = None,
) -> tuple[float, float, bool]:
    """Time the loop version against the array version. Returns both in ms, and if they match."""
    image, mask = _unpack(pixels, width, height, boxes, target)
    start = time.perf_counter()
    slow = apply_effect_loops(image, mask, effect, setting)
    middle = time.perf_counter()
    fast = apply_effect(image, mask, effect, setting)
    end = time.perf_counter()
    return (middle - start) * 1000, (end - middle) * 1000, bool(np.array_equal(slow, fast))


class CanvasDetection(TypedDict):
    """What detect_rgba hands the page: boxes as [x, y, width, height], and every attempt."""

    boxes: list[list[int]]
    cascade: str | None
    attempts: list[list[str | int | float]]


def detect_rgba(pixels: bytes | bytearray | memoryview, width: int, height: int) -> CanvasDetection:
    """Find faces in canvas pixels. Returns plain values the page can read as JSON."""
    # Imported here, since OpenCV is loaded into the page only when faces are first searched for.
    from .detect import detect_faces

    rgba = np.frombuffer(pixels, dtype=np.uint8)
    if rgba.size != width * height * 4:
        raise ValueError("The pixel data does not match the width and height.")
    image = np.ascontiguousarray(rgba.reshape(height, width, 4)[..., :3])
    check_image(image)
    found = detect_faces(image)
    return {
        "boxes": [[b.x, b.y, b.width, b.height] for b in found.boxes],
        "cascade": found.cascade,
        "attempts": [[a.cascade, a.found, a.hits, a.ms] for a in found.attempts],
    }
