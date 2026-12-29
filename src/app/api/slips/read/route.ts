import { type FormCategory, getFormCategories } from "@/features/expenses/expense-categories";
import { readSlip } from "@/features/slips/read-slip";
import { checkSlipFile, MAX_SLIP_BYTES } from "@/features/slips/slip-file";
import { DAILY_SLIP_READS, reserveSlipRead } from "@/features/slips/slip-quota";
import type { SlipReadResult } from "@/features/slips/slip-result";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

// POST /api/slips/read: one slip image in (form field "slip"), one draft or error out.
// A route handler rather than a server action because the review screen reads three slips
// at once, and the browser runs server actions one at a time.
//
// It joins two features (expenses for the categories, slips for the reader), which is the
// app layer's job. Nothing is saved here; the image is never stored or logged.

/** Room for the multipart boundaries and headers around the image. */
const MAX_BODY_BYTES = MAX_SLIP_BYTES + 64 * 1024;

function reply(result: SlipReadResult, status = 200) {
  return Response.json(result, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Only this site's own pages may call it. Server actions get this check from Next; a route
 * handler doesn't, and without it another site could make a signed-in browser spend credit.
 */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  // Behind several proxies this can be a list; the first entry is the host the browser used.
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwarded || request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return reply({ ok: false, error: "This request didn't come from Expi Track." }, 403);
  }
  // Browsers always send the length of a form upload. Without one the body could be any
  // size, and formData() would read all of it into memory before the file check.
  const length = Number(request.headers.get("content-length"));
  if (!request.headers.has("content-length") || !Number.isFinite(length)) {
    return reply({ ok: false, error: "Choose a slip image." }, 411);
  }
  if (length > MAX_BODY_BYTES) {
    return reply({ ok: false, error: "This image is over 4 MB. Try a screenshot of the slip instead." }, 413);
  }

  // The user comes from the session cookie, never from the request body.
  const session = await getSession();
  if (!session) return reply({ ok: false, error: "You're signed out. Sign in again to read slips." }, 401);
  if (isDemoUser(session.user)) {
    return reply({ ok: false, error: "Slip reading is off in the demo. Add expenses by hand instead." }, 403);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ ok: false, error: "Choose a slip image." }, 400);
  }
  const file = await checkSlipFile(form.get("slip"));
  if (!file.ok) return reply({ ok: false, error: file.error }, 400);

  // The categories load first, so a database problem never uses up a read. Then the server's
  // own limit, taken only for a file that will really be sent to Claude.
  let categories: FormCategory[];
  try {
    categories = await getFormCategories(session.user.id);
    if (!(await reserveSlipRead(session.user.id))) {
      return reply(
        {
          ok: false,
          error: `You've read ${DAILY_SLIP_READS} slips in the last 24 hours. Try again later, or add these by hand.`,
        },
        429,
      );
    }
  } catch {
    // No details to the browser: they could leak database internals.
    return reply({ ok: false, error: "Couldn't start reading this slip. Retry it." }, 500);
  }

  // readSlip turns every Claude problem into a message for the row; it doesn't throw.
  return reply(await readSlip({ user: session.user, image: file.image, categories }));
}
