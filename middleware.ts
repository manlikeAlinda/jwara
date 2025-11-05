import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import type { JWT } from "next-auth/jwt";

const PROTECTED = [/^\/dashboard/, /^\/account/, /^\/admin/];

const SESSION_COOKIES = [
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
];

function hasSessionCookie(req: NextRequest): boolean {
  const cookies = req.cookies.getAll();
  return cookies.some(c => SESSION_COOKIES.includes(c.name) && Boolean(c.value));
}

// Narrow the token shape safely without `any`
type JwtWithUser = JWT & { user?: { roles?: unknown } };

function rolesFromToken(token: JWT | null): string[] {
  const t = token as JwtWithUser | null;
  const r = t?.user?.roles;
  if (Array.isArray(r)) return r.map(x => String(x).toLowerCase());
  return [];
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Gate by session presence (fast path)
  if (PROTECTED.some(re => re.test(pathname))) {
    if (!hasSessionCookie(req)) {
      const url = new URL("/login", req.url);
      url.search = search;
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }

  // Role enforcement via JWT
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const roles = rolesFromToken(token);

  // Admin-only areas
  if (pathname.startsWith("/admin") || pathname.startsWith("/dashboard")) {
    if (!roles.includes("administrator")) {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/account/:path*", "/admin/:path*"],
};
