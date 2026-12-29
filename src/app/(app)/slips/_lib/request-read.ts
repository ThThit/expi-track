import { type SlipReadResult, slipReadResultSchema } from "@/features/slips/slip-result";

/**
 * Sends one shrunk slip to the server (POST /api/slips/read) and checks the answer before
 * trusting it. Every outcome is a result for the row, never a thrown error.
 */
export async function requestRead(image: Blob, signal: AbortSignal): Promise<SlipReadResult> {
  const body = new FormData();
  body.append("slip", image, "slip.jpg");
  let response: Response;
  try {
    response = await fetch("/api/slips/read", { method: "POST", body, signal });
  } catch {
    // Also reached when the row was removed or the screen closed; the caller ignores that result.
    return { ok: false, error: "You seem to be offline. Retry this slip." };
  }
  // Error answers carry { ok: false, error } too, so the body decides, not the status code.
  const parsed = slipReadResultSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) return { ok: false, error: "Something went wrong reading this slip. Retry it." };
  return parsed.data;
}
