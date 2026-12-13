"""HaarLine: makes the website's copies of the sample photos.

Run from the repository root after adding or changing a photo in samples/:

    python scripts/prepare_samples.py

For each photo in SAMPLES it saves a web copy at the working size (1280 on the long side) and a
thumbnail in public/samples/, and lists them in src/samples.json. The faces are not stored: the
page finds them itself, with the same haarline.detect and OpenCV running in the browser.
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

from haarline.images import MAX_SIDE, load_image

ROOT = Path(__file__).resolve().parent.parent
THUMB_SIDE = 160

# id, file in samples/, and its label in the page.
SAMPLES = [
    ("dog", "dog.jpg", "Dog"),
    ("cat", "cat.jpg", "Cat"),
    ("person", "person.jpg", "Portrait"),
    ("astronaut", "astronaut.jpg", "Astronaut"),
]


def main() -> None:
    out = ROOT / "public" / "samples"
    out.mkdir(parents=True, exist_ok=True)
    entries = []
    for sample_id, file, label in SAMPLES:
        image = load_image(ROOT / "samples" / file, max_side=MAX_SIDE)
        Image.fromarray(image).save(out / f"{sample_id}.webp", quality=84, method=6)
        thumb = Image.fromarray(image)
        thumb.thumbnail((THUMB_SIDE, THUMB_SIDE), Image.Resampling.LANCZOS)
        thumb.save(out / f"{sample_id}-thumb.webp", quality=80, method=6)
        height, width = image.shape[:2]
        entries.append({"id": sample_id, "label": label, "width": width, "height": height})
        print(f"{sample_id}: {width}x{height}")

    text = json.dumps(entries, indent=2) + "\n"
    (ROOT / "src" / "samples.json").write_text(text, encoding="utf-8")


if __name__ == "__main__":
    main()
