"""Face detection on the sample photos, and the haarline command."""

from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from haarline.__main__ import main
from haarline.canvas import compare_rgba, detect_rgba, process_rgba
from haarline.detect import CASCADES, detect_faces
from haarline.images import load_image

FIXTURES = Path(__file__).parent / "fixtures"
SAMPLES = Path(__file__).parents[2] / "samples"


@pytest.mark.parametrize(
    ("photo", "cascade", "center"),
    [
        ("dog.jpg", "haarcascade_frontalcatface_extended.xml", (424, 288)),
        ("cat.jpg", "haarcascade_frontalcatface.xml", (427, 347)),
        ("person.jpg", "haarcascade_frontalface_default.xml", (442, 597)),
        ("astronaut.jpg", "haarcascade_frontalface_default.xml", (435, 435)),
    ],
)
def test_each_sample_face_is_found_once_by_the_expected_cascade(
    photo: str, cascade: str, center: tuple[int, int]
) -> None:
    found = detect_faces(load_image(SAMPLES / photo))
    assert found.cascade == cascade
    assert len(found.boxes) == 1
    face = found.boxes[0]
    # Within 20 pixels of where the face is, so a new OpenCV version can move it a little.
    assert abs(face.x + face.width // 2 - center[0]) <= 20
    assert abs(face.y + face.height // 2 - center[1]) <= 20


def test_paws_and_grass_find_no_face() -> None:
    found = detect_faces(load_image(FIXTURES / "paws.jpg"))
    assert found.boxes == [] and found.cascade is None


def test_large_photos_are_scaled_down(tmp_path: Path) -> None:
    Image.new("RGB", (4000, 1000), "white").save(tmp_path / "wide.png")
    assert load_image(tmp_path / "wide.png").shape == (320, 1280, 3)


def test_the_command_line_finds_the_face_and_saves(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    out = tmp_path / "out.png"
    assert main([str(SAMPLES / "person.jpg"), str(out), "--effect", "pixelate"]) == 0
    assert "1 face(s)" in capsys.readouterr().out
    original = load_image(SAMPLES / "person.jpg")
    result = np.asarray(Image.open(out))
    assert result.shape == original.shape
    # The face is kept and the background is changed.
    np.testing.assert_array_equal(result[560:620, 400:480], original[560:620, 400:480])
    assert not np.array_equal(result[:200, :200], original[:200, :200])


def test_the_command_line_asks_for_a_box_when_no_face_is_found(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    paws = str(FIXTURES / "paws.jpg")
    assert main([paws, str(tmp_path / "out.png")]) == 1
    assert "--box" in capsys.readouterr().err
    assert main([paws, str(tmp_path / "out.png"), "--box", "10,10,50,50"]) == 0


def test_canvas_pixels_round_trip() -> None:
    rgba = np.zeros((4, 6, 4), dtype=np.uint8)
    rgba[..., 3] = 7
    out = process_rgba(rgba.tobytes(), 6, 4, [(0, 0, 3, 4)], "negative", "inside")
    result = np.frombuffer(out, dtype=np.uint8).reshape(4, 6, 4)
    assert (result[:, :3, :3] == 255).all() and (result[:, 3:, :3] == 0).all()
    assert (result[..., 3] == 255).all()
    with pytest.raises(ValueError, match="does not match"):
        process_rgba(b"\x00" * 10, 6, 4, [(0, 0, 3, 4)], "negative", "inside")


def test_compare_times_both_versions_and_checks_they_match() -> None:
    rgba = np.random.default_rng(3).integers(0, 256, (30, 40, 4), dtype=np.uint8)
    loop_ms, array_ms, same = compare_rgba(
        rgba.tobytes(), 40, 30, [(5, 5, 10, 10)], "blur", "outside", 5
    )
    assert same and loop_ms > array_ms > 0


def test_all_four_cascades_run_and_the_strongest_face_wins() -> None:
    # In the astronaut photo every cascade finds something, and the human face is the strongest.
    found = detect_faces(load_image(SAMPLES / "astronaut.jpg"))
    assert [attempt.cascade for attempt in found.attempts] == list(CASCADES)
    assert all(attempt.found >= 1 for attempt in found.attempts)
    winner = max(found.attempts, key=lambda attempt: attempt.hits)
    assert found.cascade == winner.cascade == "haarcascade_frontalface_default.xml"
    assert all(attempt.ms >= 0 for attempt in found.attempts)
    nothing = detect_faces(load_image(FIXTURES / "paws.jpg"))
    assert [attempt.cascade for attempt in nothing.attempts] == list(CASCADES)
    assert all(attempt.found == attempt.hits == 0 for attempt in nothing.attempts)


def test_canvas_pixels_can_be_searched_for_faces() -> None:
    image = load_image(SAMPLES / "dog.jpg")
    alpha = np.full((*image.shape[:2], 1), 255, dtype=np.uint8)
    rgba = np.concatenate([image, alpha], axis=2)
    found = detect_rgba(rgba.tobytes(), image.shape[1], image.shape[0])
    assert found["cascade"] == "haarcascade_frontalcatface_extended.xml"
    assert len(found["boxes"]) == 1  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="does not match"):
        detect_rgba(b"\x00" * 8, 4, 4)
