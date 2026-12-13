"""Rectangles on an image and the mask of pixels an effect may change."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

import numpy as np
import numpy.typing as npt

Mask = npt.NDArray[np.bool_]
Target = Literal["inside", "outside"]


@dataclass(frozen=True)
class Box:
    """A rectangle in image pixels: the top left corner, then its width and height."""

    x: int
    y: int
    width: int
    height: int

    def __post_init__(self) -> None:
        values = (self.x, self.y, self.width, self.height)
        if any(isinstance(v, bool) or not isinstance(v, int) for v in values):
            raise ValueError("A box needs whole numbers.")
        if self.width <= 0 or self.height <= 0:
            raise ValueError("A box needs a positive width and height.")

    def clipped(self, width: int, height: int) -> Box | None:
        """The part of the box inside a width x height image, or None if it is all outside."""
        left, top = max(0, self.x), max(0, self.y)
        right, bottom = min(width, self.x + self.width), min(height, self.y + self.height)
        if left >= right or top >= bottom:
            return None
        return Box(left, top, right - left, bottom - top)


def region_mask(shape: tuple[int, ...], boxes: list[Box]) -> Mask:
    """True for every pixel inside at least one box."""
    height, width = shape[0], shape[1]
    mask = np.zeros((height, width), dtype=bool)
    for box in boxes:
        part = box.clipped(width, height)
        if part is not None:
            mask[part.y : part.y + part.height, part.x : part.x + part.width] = True
    return mask


def target_mask(shape: tuple[int, ...], boxes: list[Box], target: Target) -> Mask:
    """The pixels to change: inside the boxes, or everything outside them."""
    if target not in ("inside", "outside"):
        raise ValueError('The target is "inside" or "outside".')
    inside = region_mask(shape, boxes)
    if not inside.any():
        raise ValueError("Select a region first.")
    return inside if target == "inside" else ~inside
