// Checks one uploaded slip image before anything is sent to Claude. The image stays in
// memory: it is never written to disk, stored or logged (CLAUDE.md, Security).

/**
 * Under Claude's 5 MB image limit and the 4.5 MB request limit of hosts such as Vercel.
 * The review screen shrinks photos to a few hundred KB before upload, far below this.
 */
export const MAX_SLIP_BYTES = 4 * 1024 * 1024;

export type SlipMediaType = "image/jpeg" | "image/png" | "image/webp";

export type SlipImage = { mediaType: SlipMediaType; base64: string };

export type SlipFileCheck = { ok: true; image: SlipImage } | { ok: false; error: string };

/**
 * The type is read from the file's first bytes, not from its name or the browser's label,
 * which the sender controls.
 */
function sniffMediaType(bytes: Uint8Array): SlipMediaType | null {
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  // RIFF....WEBP
  if (startsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return null;
}

export async function checkSlipFile(file: unknown): Promise<SlipFileCheck> {
  if (!(file instanceof Blob) || file.size === 0) {
    return { ok: false, error: "Choose a slip image." };
  }
  if (file.size > MAX_SLIP_BYTES) {
    return { ok: false, error: "This image is over 4 MB. Try a screenshot of the slip instead." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mediaType = sniffMediaType(bytes);
  if (!mediaType) {
    return { ok: false, error: "Use a JPEG, PNG or WebP image of the slip." };
  }
  return { ok: true, image: { mediaType, base64: Buffer.from(bytes).toString("base64") } };
}
