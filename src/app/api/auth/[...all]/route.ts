import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// better-auth answers every /api/auth/* request: sign-in, the Google callback, session, sign-out.
export const { GET, POST } = toNextJsHandler(auth);
