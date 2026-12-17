"""The effects: each array version against its loop version, inside and outside a box."""

from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from haarline import EFFECTS, Box, apply_effect, box_blur, pixelate, target_mask
from haarline.reference import apply_effect_loops

SAMPLES = Path(__file__).parents[2] / "samples"


@pytest.fixture(scope="module")
def cat() -> np.ndarray:
    """A small crop of a real photo, so edges and noise are tested, not just flat colors."""
    image = np.asarray(Image.open(SAMPLES / "cat.jpg").convert("RGB"))
    return image[340:383, 390:443].copy()  # around the cat's left eye


@pytest.mark.parametrize("effect", EFFECTS)
@pytest.mark.parametrize("target", ["inside", "outside"])
def test_array_version_matches_the_loops(cat: np.ndarray, effect: str, target: str) -> None:
    mask = target_mask(cat.shape, [Box(10, 8, 20, 17)], target)  # type: ignore[arg-type]
    setting = {"blur": 7, "pixelate": 6, "negative": None, "brightness": -40}[effect]
    fast = apply_effect(cat, mask, effect, setting)  # type: ignore[arg-type]
    slow = apply_effect_loops(cat, mask, effect, setting)  # type: ignore[arg-type]
    np.testing.assert_array_equal(fast, slow)


@pytest.mark.parametrize("effect", EFFECTS)
def test_pixels_outside_the_mask_never_change(cat: np.ndarray, effect: str) -> None:
    mask = target_mask(cat.shape, [Box(5, 5, 12, 12)], "inside")
    result = apply_effect(cat, mask, effect)  # type: ignore[arg-type]
    np.testing.assert_array_equal(result[~mask], cat[~mask])


def test_the_input_is_left_alone(cat: np.ndarray) -> None:
    before = cat.copy()
    apply_effect(cat, target_mask(cat.shape, [Box(0, 0, 10, 10)], "outside"), "negative")
    np.testing.assert_array_equal(cat, before)


def test_blur_of_a_flat_color_is_the_same_color() -> None:
    flat = np.full((20, 30, 3), (12, 200, 99), dtype=np.uint8)
    np.testing.assert_array_equal(box_blur(flat, 9), flat)


def test_pixelate_paints_each_square_its_average() -> None:
    image = np.zeros((4, 4, 3), dtype=np.uint8)
    image[0, 0] = 200  # one bright pixel in the top left 2 x 2 square
    result = pixelate(image, 2)
    assert (result[:2, :2] == 50).all()
    assert (result[2:, :] == 0).all() and (result[:, 2:] == 0).all()


def test_pixelate_handles_squares_cut_by_the_edge() -> None:
    image = np.arange(5 * 7 * 3, dtype=np.uint8).reshape(5, 7, 3)
    mask = np.ones((5, 7), dtype=bool)
    np.testing.assert_array_equal(
        pixelate(image, 3), apply_effect_loops(image, mask, "pixelate", 3)
    )


def test_brightness_stops_at_0_and_255() -> None:
    image = np.array([[[0, 128, 250]]], dtype=np.uint8)
    mask = np.ones((1, 1), dtype=bool)
    assert apply_effect(image, mask, "brightness", 100).tolist() == [[[100, 228, 255]]]
    assert apply_effect(image, mask, "brightness", -120).tolist() == [[[0, 8, 130]]]


@pytest.mark.parametrize(
    ("effect", "setting"),
    [("blur", 4), ("blur", 1), ("pixelate", 1), ("brightness", 300), ("blur", True)],
)
def test_bad_settings_are_refused(cat: np.ndarray, effect: str, setting: int) -> None:
    mask = np.ones(cat.shape[:2], dtype=bool)
    with pytest.raises(ValueError):
        apply_effect(cat, mask, effect, setting)  # type: ignore[arg-type]


def test_bad_images_and_masks_are_refused(cat: np.ndarray) -> None:
    with pytest.raises(ValueError, match="RGB image"):
        apply_effect(cat.astype(np.float32), np.ones(cat.shape[:2], bool), "negative")
    with pytest.raises(ValueError, match="mask"):
        apply_effect(cat, np.ones((3, 3), bool), "negative")
    with pytest.raises(ValueError, match="Unknown effect"):
        apply_effect(cat, np.ones(cat.shape[:2], bool), "sepia")  # type: ignore[arg-type]
