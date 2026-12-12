/**
 * The photo, made small in the browser before it leaves the phone: the longest side at most MAX_SIDE, a JPEG at
 * JPEG_QUALITY, drawn again on a canvas — which also leaves behind everything else the file carried (EXIF: the place,
 * the time, the phone). The picture is turned upright first (the orientation the camera wrote).
 */
import { JPEG_QUALITY, MAX_BYTES, MAX_SIDE } from './flag';

/** The size to draw at: the same proportions, the longest side at most `max`. */
export function fitSize(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      /* an older browser: through an <img> below */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The photo as a small JPEG without metadata, or an error when the browser cannot open it (some HEIC files). */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const image = await decode(file);
  try {
    const { width, height } = fitSize(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image.source, 0, 0, width, height);
    const encode = (q: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));
    let blob = await encode(JPEG_QUALITY);
    if (blob && blob.size > MAX_BYTES) blob = await encode(0.6);
    if (!blob) throw new Error('encode');
    return blob;
  } finally {
    image.close();
  }
}
