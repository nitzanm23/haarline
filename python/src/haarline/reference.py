"""The same four effects as plain loops over pixels, the way the notebook first writes them.

These are slow on purpose: they are easy to read and easy to trust. The tests run them on
small images and check that `filters.apply_effect` gives exactly the same pixels.
"""

from __future__ import annotations

import numpy as np

from .filters import SETTINGS, Effect, Image, check_image, check_setting
from .regions import Mask


def apply_effect_loops(
    image: Image, mask: Mask, effect: Effect, setting: int | None = None
) -> Image:
    """The same result as apply_effect, written as plain loops over the pixels."""
    check_image(image)
    value = SETTINGS[effect][2] if setting is None else setting
    if effect != "negative":
        check_setting(effect, value)
    height, width = image.shape[:2]
    output = image.copy()

    if effect == "blur":
        radius = value // 2
        padded = np.pad(image, ((radius, radius), (radius, radius), (0, 0)), mode="reflect")
        for y in range(height):
            for x in range(width):
                if mask[y, x]:
                    for c in range(3):
                        window = padded[y : y + value, x : x + value, c]
                        output[y, x, c] = int(window.sum()) // (value * value)

    elif effect == "pixelate":
        for top in range(0, height, value):
            for left in range(0, width, value):
                square = image[top : top + value, left : left + value]
                count = square.shape[0] * square.shape[1]
                color = square.astype(np.int64).sum(axis=(0, 1)) // count
                for y in range(top, top + square.shape[0]):
                    for x in range(left, left + square.shape[1]):
                        if mask[y, x]:
                            output[y, x] = color

    else:
        for y in range(height):
            for x in range(width):
                if mask[y, x]:
                    for c in range(3):
                        v = int(image[y, x, c])
                        output[y, x, c] = (
                            255 - v if effect == "negative" else min(255, max(0, v + value))
                        )

    return output
