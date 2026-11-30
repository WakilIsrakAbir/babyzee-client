import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Pass through static assets & public pages cleanly
  if (pathname.startsWith("/admin")) {
    const hasSessionCookie = request.cookies.has("babyzee_token");
    // Optimistic check when cookie is on shared localhost/root domain;
    // admin layout & Express API also enforce strict JWT role=admin verification.
    if (!hasSessionCookie && request.nextUrl.hostname === "localhost") {
      const loginUrl = new URL("/account?redirect=" + encodeURIComponent(pathname), request.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
