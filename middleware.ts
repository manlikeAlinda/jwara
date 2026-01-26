// middleware.ts

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import type { AppUser } from "@/modules/identity/domain/principal";
import { hasRole } from "@/modules/identity/server/policy";

const ADMIN_PATHS = ["/admin", "/dashboard", "/workshop"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public routes
  if (
    pathname === "/" ||
    pathname.startsWith("/signin") ||
    pathname.startsWith("/api/auth")
  ) {
    return NextResponse.next();
  }

  const token = await getToken({ req });
  const user = token?.user as AppUser | undefined;

  if (!user) {
    const url = req.nextUrl.clone();
    url.pathname = "/signin";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  const needsAdmin = ADMIN_PATHS.some((p) => pathname.startsWith(p));
  if (needsAdmin && !hasRole(user, ["administrator"])) {
    const url = req.nextUrl.clone();
    url.pathname = "/forbidden";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
