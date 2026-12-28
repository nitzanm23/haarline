/**
 * HaarLine: turning a photo file into pixels the Python worker can read.
 */

import type { Size } from "./geometry";

/** The longest side Python works on. Bigger photos are scaled down first, like the notebook. */
export const MAX_SIDE = 1280;

export interface Photo extends Size {
  /** RGBA bytes, kept unchanged as the "before" image. */
  pixels: ImageData;
  name: string;
}

/** The size a photo is scaled to, at most max on its long side and never larger. */
export function fitSize(width: number, height: number, max = MAX_SIDE): Size {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Decodes an image file or URL, turned upright from its EXIF data, at most MAX_SIDE wide. */
export async function loadPhoto(
  source: Blob,
  name: string,
  max = MAX_SIDE,
): Promise<Photo> {
  const bitmap = await createImageBitmap(source, {
    imageOrientation: "from-image",
  });
  const size = fitSize(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw to a canvas.");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  return {
    ...size,
    pixels: context.getImageData(0, 0, size.width, size.height),
    name,
  };
}

/** A smaller copy of a photo, for timing the slow loop version. */
export function shrink(photo: Photo, max: number): Photo {
  const size = fitSize(photo.width, photo.height, max);
  const source = document.createElement("canvas");
  source.width = photo.width;
  source.height = photo.height;
  source.getContext("2d")?.putImageData(photo.pixels, 0, 0);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw to a canvas.");
  context.drawImage(source, 0, 0, size.width, size.height);
  return {
    ...size,
    pixels: context.getImageData(0, 0, size.width, size.height),
    name: photo.name,
  };
}

/** A safe file name for the download, from the photo's name and the effect. */
export function downloadName(photoName: string, effect: string): string {
  const base =
    photoName
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "photo";
  return `${base}-${effect}.png`;
}
