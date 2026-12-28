import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth";

// The signed-in user's session, read from the request cookie on the server. null when signed out.
// cache(): every caller in one request shares a single lookup.
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);
