"""The four effects, written by hand with NumPy arrays.

No blur or pixelate function from OpenCV or Pillow is used. Each effect computes the whole
image at once with array math, and `apply_effect` then keeps the new pixels only where the
mask says so. `reference.py` has the same effects as plain loops, and the tests check that
both give the same pixels.
"""

from __future__ import annotations

from typing import Literal

import numpy as np
import numpy.typing as npt

from .regions import Mask

Image = npt.NDArray[np.uint8]
Effect = Literal["blur", "pixelate", "negative", "brightness"]

EFFECTS: tuple[Effect, ...] = ("blur", "pixelate", "negative", "brightness")

# The range of the one setting each effect has, and its starting value.
SETTINGS: dict[Effect, tuple[int, int, int]] = {
    "blur": (3, 61, 41),
    "pixelate": (2, 96, 24),
    "negative": (0, 0, 0),
    "brightness": (-120, 120, 50),
}


def check_image(image: Image) -> None:
    """Accept only what the effects expect: height x width x 3 bytes."""
    if (
        not isinstance(image, np.ndarray)
        or image.dtype != np.uint8
        or image.ndim != 3
        or image.shape[2] != 3
        or image.shape[0] == 0
        or image.shape[1] == 0
    ):
        raise ValueError("Expected an RGB image as a height x width x 3 uint8 array.")


def check_setting(effect: Effect, value: int) -> None:
    """Raise a readable ValueError when a setting is outside its effect's range."""
    low, high, _ = SETTINGS[effect]
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"The {effect} setting must be a whole number from {low} to {high}.")
    if effect == "blur" and value % 2 == 0:
        raise ValueError("The blur size must be odd, so the window has a center pixel.")


def box_blur(image: Image, size: int) -> Image:
    """Each pixel becomes the average of the size x size square around it.

    Adding up size * size values for every pixel is slow. A summed-area table makes each
    square cost four lookups: sums[y, x] holds the total of everything above and to the
    left of (y, x), so a square's total is its bottom right corner, minus the strip above
    it and the strip to its left, plus the corner that was taken away twice.
    """
    check_image(image)
    check_setting("blur", size)
    radius = size // 2
    # Mirror the edges, so pixels near the border still have a full square around them.
    padded = np.pad(image, ((radius, radius), (radius, radius), (0, 0)), mode="reflect")
    sums = padded.astype(np.int64).cumsum(axis=0).cumsum(axis=1)
    sums = np.pad(sums, ((1, 0), (1, 0), (0, 0)))
    totals = sums[size:, size:] - sums[:-size, size:] - sums[size:, :-size] + sums[:-size, :-size]
    return (totals // (size * size)).astype(np.uint8)


def pixelate(image: Image, block: int) -> Image:
    """Split the image into block x block squares and paint each one its average color."""
    check_image(image)
    check_setting("pixelate", block)
    height, width = image.shape[:2]
    rows = np.arange(0, height, block)
    cols = np.arange(0, width, block)
    # reduceat adds up the pixels between each pair of starting points, first by rows, then
    # by columns, which gives one total per square.
    totals = np.add.reduceat(np.add.reduceat(image.astype(np.int64), rows, axis=0), cols, axis=1)
    # Squares on the right and bottom edges can be smaller, so each has its own pixel count.
    # The int64 keeps NumPy's type stubs from reading these differences as time spans.
    heights = np.diff(np.append(rows, height)).astype(np.int64)
    widths = np.diff(np.append(cols, width)).astype(np.int64)
    colors = (totals // (heights[:, None] * widths[None, :])[..., None]).astype(np.uint8)
    result: Image = colors.repeat(block, axis=0).repeat(block, axis=1)[:height, :width]
    return result


def negative(image: Image) -> Image:
    """Turn every channel value v into 255 - v."""
    check_image(image)
    return 255 - image


def brightness(image: Image, amount: int) -> Image:
    """Add the same amount to every channel, kept between 0 and 255."""
    check_image(image)
    check_setting("brightness", amount)
    # uint8 would wrap around past 255, so the sum is done in a wider type first.
    return np.clip(image.astype(np.int16) + amount, 0, 255).astype(np.uint8)


def apply_effect(image: Image, mask: Mask, effect: Effect, setting: int | None = None) -> Image:
    """Return a new image where the masked pixels have the effect and the rest are untouched.

    Blur and pixelate read the whole original image, so a blurred background next to a face
    still averages in a few face pixels at the border. That matches how the loop version
    in the notebook behaves.
    """
    check_image(image)
    if not isinstance(mask, np.ndarray) or mask.dtype != bool or mask.shape != image.shape[:2]:
        raise ValueError("The mask must be a boolean array the size of the image.")
    if effect not in EFFECTS:
        raise ValueError(f"Unknown effect {effect!r}. Use one of {', '.join(EFFECTS)}.")
    value = SETTINGS[effect][2] if setting is None else setting
    if effect == "blur":
        changed = box_blur(image, value)
    elif effect == "pixelate":
        changed = pixelate(image, value)
    elif effect == "negative":
        changed = negative(image)
    else:
        changed = brightness(image, value)
    return np.where(mask[..., None], changed, image)
