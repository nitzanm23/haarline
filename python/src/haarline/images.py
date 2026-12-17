"""Reading and writing image files with Pillow."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image as PILImage
from PIL import ImageOps

from .filters import Image

# The same working size as the website, so a photo gives the same faces everywhere.
MAX_SIDE = 1280


def load_image(path: str | Path, max_side: int = MAX_SIDE) -> Image:
    """Open a photo as an RGB array, turned upright and scaled down to at most max_side."""
    with PILImage.open(path) as source:
        # Phones save photos sideways and record the turn in EXIF. This applies it.
        upright = ImageOps.exif_transpose(source).convert("RGB")
    upright.thumbnail((max_side, max_side), PILImage.Resampling.LANCZOS)
    return np.asarray(upright).copy()


def save_image(image: Image, path: str | Path) -> None:
    """Save an image in the format its file name ends with."""
    PILImage.fromarray(image).save(path)
