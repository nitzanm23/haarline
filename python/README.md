# haarline

Blur, pixelate, invert, or brighten the background of a photo and keep the face, or the other way
around. Part of [HaarLine](https://github.com/nitzanm23/haarline).

```bash
pip install "./python[full]"
haarline dog.jpg out.png --effect pixelate --target outside
```

```python
from haarline import Box, apply_effect, target_mask
from haarline.detect import detect_faces
from haarline.images import load_image, save_image

image = load_image("dog.jpg")
found = detect_faces(image)
print(found.cascade, [(a.cascade, a.found, a.ms) for a in found.attempts])
boxes = found.boxes or [Box(200, 260, 400, 400)]
mask = target_mask(image.shape, boxes, "outside")
save_image(apply_effect(image, mask, "blur", 41), "out.png")
```

| Module         | What it does                                                         | Needs         |
| -------------- | -------------------------------------------------------------------- | ------------- |
| `filters.py`   | The four effects with NumPy arrays, and `apply_effect` with a mask   | NumPy         |
| `reference.py` | The same effects as plain loops, which the tests compare against     | NumPy         |
| `regions.py`   | `Box`, and the mask of pixels inside or outside the boxes            | NumPy         |
| `detect.py`    | Face detection with four Haar cascades, and a log of every attempt   | OpenCV        |
| `images.py`    | Reading and saving files, turned upright and scaled to 1280 px       | Pillow        |
| `canvas.py`    | The bridge to the website's canvas pixels (RGBA bytes), detection too | NumPy, OpenCV |

Only NumPy is required, so the website can start the package in the browser before OpenCV has
loaded. `[full]` adds OpenCV and Pillow for detection and files.

```bash
pip install -e ".[dev]"
pytest && ruff check . && ruff format --check . && mypy
```
