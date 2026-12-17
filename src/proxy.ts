import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getDefaultPortalForRole,
  verifySessionToken,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === "/admin/login") {
    if (session) {
      return NextResponse.redirect(
        new URL(getDefaultPortalForRole(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    if (session.role !== "SUPERADMIN") {
      return NextResponse.redirect(
        new URL(getDefaultPortalForRole(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/menagjeri")) {
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    if (session.role !== "SUPERADMIN" && session.role !== "MENAGJERI") {
      return NextResponse.redirect(
        new URL(getDefaultPortalForRole(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/punetoret")) {
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/menagjeri/:path*", "/punetoret/:path*"],
};
