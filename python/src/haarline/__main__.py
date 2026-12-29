"""Command line: python -m haarline photo.jpg out.png --effect blur --target outside"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from .filters import EFFECTS, SETTINGS, apply_effect
from .images import load_image, save_image
from .regions import Box, target_mask


def parse_box(text: str) -> Box:
    """Read a --box value, "x,y,width,height", as a Box."""
    try:
        x, y, width, height = (int(part) for part in text.split(","))
    except ValueError as error:
        raise argparse.ArgumentTypeError(
            "A box is x,y,width,height, for example 40,60,200,200."
        ) from error
    return Box(x, y, width, height)


def main(argv: list[str] | None = None) -> int:
    """Run the haarline command and return its exit code."""
    parser = argparse.ArgumentParser(
        prog="haarline",
        description="Apply an effect to the face in a photo, or to everything around it.",
    )
    parser.add_argument("input", type=Path, help="the photo to read")
    parser.add_argument("output", type=Path, help="where to save the result, such as out.png")
    parser.add_argument("--effect", choices=EFFECTS, default="blur")
    parser.add_argument(
        "--target",
        choices=("inside", "outside"),
        default="outside",
        help="change the face (inside) or the rest of the photo (outside)",
    )
    parser.add_argument("--setting", type=int, help="blur size, block size, or brightness amount")
    parser.add_argument(
        "--box",
        type=parse_box,
        action="append",
        help="x,y,width,height of a region, repeat for more than one. "
        "Without it, the face is found with OpenCV.",
    )
    args = parser.parse_args(argv)

    image = load_image(args.input)
    boxes: list[Box] = args.box or []
    if not boxes:
        from .detect import detect_faces

        found = detect_faces(image)
        if not found.boxes:
            print("No face found. Pass the region with --box x,y,width,height.", file=sys.stderr)
            return 1
        boxes = found.boxes
        print(f"Found {len(boxes)} face(s) with {found.cascade}.")

    setting = args.setting if args.setting is not None else SETTINGS[args.effect][2]
    try:
        result = apply_effect(
            image, target_mask(image.shape, boxes, args.target), args.effect, setting
        )
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1
    save_image(result, args.output)
    print(f"Saved {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
