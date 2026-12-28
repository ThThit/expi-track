import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Runs before the app pages render: no session cookie, no app. Sends the visitor to sign in.
//
// This is a fast first check only. It sees that a cookie exists, not that it is valid.
// Real protection is on the server: every data read takes the user from getSession()
// and filters by their userId, so a forged cookie still gets no data.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/sign-in", request.url));
}

export const config = {
  matcher: ["/home/:path*", "/expenses/:path*", "/slips/:path*"],
};
