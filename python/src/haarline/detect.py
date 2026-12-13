"""Face detection with the Haar cascades that ship with OpenCV.

OpenCV has no dog face cascade. The cat face cascades often find a dog's face too, so they
are tried first, then the two human ones. The first cascade that finds anything wins.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field

from .filters import Image, check_image
from .regions import Box

CASCADES = (
    "haarcascade_frontalcatface.xml",
    "haarcascade_frontalcatface_extended.xml",
    "haarcascade_frontalface_default.xml",
    "haarcascade_profileface.xml",
)


@dataclass(frozen=True)
class Attempt:
    """One cascade that was tried: how many faces it found, and how long it took."""

    cascade: str
    found: int
    ms: float


@dataclass(frozen=True)
class Detection:
    boxes: list[Box]
    cascade: str | None
    # Every cascade tried, in order, so the notebook and the website can show the search.
    attempts: list[Attempt] = field(default_factory=list)


def detect_faces(image: Image, min_neighbors: int = 5) -> Detection:
    """Run each cascade in turn and return the boxes from the first one that finds a face.

    min_neighbors is how many overlapping hits a spot needs before it counts. Lower finds
    more faces and more mistakes. A face smaller than a tenth of the photo's short side is
    ignored, since at that size the cascades mostly find patterns in fur or grass.
    """
    # OpenCV is imported here and not at the top, so the rest of the package also works
    # where OpenCV is not installed, such as the website.
    import cv2

    check_image(image)
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    smallest = max(24, min(image.shape[:2]) // 10)
    attempts: list[Attempt] = []
    for name in CASCADES:
        cascade = cv2.CascadeClassifier(cv2.data.haarcascades + name)  # type: ignore[attr-defined]
        if cascade.empty():
            continue
        start = time.perf_counter()
        found = cascade.detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=min_neighbors, minSize=(smallest, smallest)
        )
        attempts.append(Attempt(name, len(found), (time.perf_counter() - start) * 1000))
        if len(found):
            boxes = [Box(int(x), int(y), int(w), int(h)) for x, y, w, h in found]
            return Detection(sorted(boxes, key=lambda b: (b.x, b.y)), name, attempts)
    return Detection([], None, attempts)
