"""Boxes and the masks inside and outside them."""

import numpy as np
import pytest

from haarline import Box, region_mask, target_mask


def test_a_box_covers_its_pixels_and_no_more() -> None:
    mask = region_mask((6, 8, 3), [Box(2, 1, 3, 2)])
    assert mask.sum() == 6
    assert mask[1:3, 2:5].all()


def test_boxes_are_clipped_to_the_image() -> None:
    mask = region_mask((10, 10, 3), [Box(-5, 8, 8, 8)])
    assert mask.sum() == 3 * 2
    assert Box(20, 20, 5, 5).clipped(10, 10) is None


def test_overlapping_boxes_join() -> None:
    mask = region_mask((10, 10, 3), [Box(0, 0, 4, 4), Box(2, 2, 4, 4)])
    assert mask.sum() == 16 + 16 - 4


def test_outside_is_everything_else() -> None:
    inside = target_mask((5, 5, 3), [Box(1, 1, 2, 2)], "inside")
    outside = target_mask((5, 5, 3), [Box(1, 1, 2, 2)], "outside")
    np.testing.assert_array_equal(outside, ~inside)


def test_an_empty_selection_is_refused() -> None:
    with pytest.raises(ValueError, match="Select a region"):
        target_mask((5, 5, 3), [Box(10, 10, 2, 2)], "outside")
    with pytest.raises(ValueError):
        target_mask((5, 5, 3), [Box(1, 1, 2, 2)], "around")  # type: ignore[arg-type]


@pytest.mark.parametrize("values", [(0, 0, 0, 5), (0, 0, 5, -1), (0.5, 0, 5, 5), (True, 0, 5, 5)])
def test_bad_boxes_are_refused(values: tuple[int, int, int, int]) -> None:
    with pytest.raises(ValueError):
        Box(*values)
