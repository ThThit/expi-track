// Runs in the browser, before upload. Redraws a slip photo as a JPEG no longer than
// MAX_EDGE on its long side: Claude scales bigger images down to about this size anyway,
// so nothing readable is lost, and the upload is a few hundred KB instead of several MB.
// It also turns iPhone HEIC photos into JPEG, which the server accepts.

const MAX_EDGE = 1568;
const JPEG_QUALITY = 0.85;

/** Throws when the browser can't open the image, for example HEIC on a computer. */
export async function shrinkSlipImage(file: Blob): Promise<Blob> {
  // Applies the photo's rotation from its EXIF data, so slips aren't read sideways.
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No 2D canvas");
    // White behind transparent screenshots: JPEG has no transparency and would turn it black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("JPEG encode failed"))), "image/jpeg", JPEG_QUALITY),
    );
  } finally {
    bitmap.close();
  }
}
