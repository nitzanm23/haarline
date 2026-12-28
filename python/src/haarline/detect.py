"""Face detection with the Haar cascades that ship with OpenCV.

OpenCV has no dog face cascade, but the cat face cascades often find a dog's face too. All four
cascades run on every photo, and the one with the strongest face wins. A cascade slides a window
over the photo at many sizes, and every window position that looks like a face is a hit. A real
face collects many overlapping hits, often over 100 for a human face, while a pattern in fur or
a shirt collects only a few. So a cat cascade cannot claim a person, and a human cascade cannot
claim a cat.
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
    """One cascade: how many faces it found, the most hits on one of them, and how long it took."""

    cascade: str
    found: int
    hits: int
    ms: float


@dataclass(frozen=True)
class Detection:
    """The faces found, the cascade that found them, and every cascade tried."""

    boxes: list[Box]
    cascade: str | None
    # Every cascade, in order, so the notebook and the website can show the search.
    attempts: list[Attempt] = field(default_factory=list)


def detect_faces(image: Image, min_neighbors: int = 5) -> Detection:
    """Run all four cascades and return the boxes of the one with the strongest face.

    min_neighbors is how many overlapping hits a spot needs before it counts at all. Lower finds
    more faces and more mistakes. A face smaller than a tenth of the photo's short side is
    ignored, since at that size the cascades mostly find patterns in fur or grass. When two
    cascades have the same number of hits, the one earlier in CASCADES wins.
    """
    # OpenCV is imported here and not at the top, so the rest of the package also works
    # where OpenCV is not installed, such as the website before OpenCV has loaded.
    import cv2

    check_image(image)
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    smallest = max(24, min(image.shape[:2]) // 10)
    attempts: list[Attempt] = []
    best: tuple[int, str, list[Box]] | None = None
    for name in CASCADES:
        cascade = cv2.CascadeClassifier(cv2.data.haarcascades + name)  # type: ignore[attr-defined]
        if cascade.empty():
            continue
        start = time.perf_counter()
        # detectMultiScale2 also returns how many hits each face collected.
        found, hits = cascade.detectMultiScale2(
            gray, scaleFactor=1.1, minNeighbors=min_neighbors, minSize=(smallest, smallest)
        )
        ms = (time.perf_counter() - start) * 1000
        strongest = int(max(hits)) if len(found) else 0
        attempts.append(Attempt(name, len(found), strongest, ms))
        if len(found) and (best is None or strongest > best[0]):
            boxes = [Box(int(x), int(y), int(w), int(h)) for x, y, w, h in found]
            best = (strongest, name, sorted(boxes, key=lambda b: (b.x, b.y)))
    if best is None:
        return Detection([], None, attempts)
    return Detection(best[2], best[1], attempts)
