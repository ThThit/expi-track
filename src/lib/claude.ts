import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// The one Claude API client. It is used only to read slips (features/slips), and only on
// the server: "server-only" makes the build fail if a client component imports this file,
// so the API key in ANTHROPIC_API_KEY can never reach the browser.
//
// Callers must check isDemoUser() (src/lib/demo.ts) before using it: demo mode never calls
// Claude.

/** The model that reads slips. Cheap, fast, and reads images. */
export const SLIP_MODEL = "claude-haiku-5-5";

/** One slip read should take seconds; give up on an attempt after 30. */
const REQUEST_TIMEOUT_MS = 30_000;

/** The SDK retries connection errors, 429 and 5xx. One retry is enough for one slip. */
const MAX_RETRIES = 1;

let client: Anthropic | undefined;

/**
 * The shared client, created on first use rather than at import, so a build or a page
 * that never reads a slip doesn't need the key.
 */
export function getClaude(): Anthropic {
  client ??= new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    timeout: REQUEST_TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  return client;
}
