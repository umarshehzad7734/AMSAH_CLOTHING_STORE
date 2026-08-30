import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * Edge guard for protected routes (Next.js `proxy`, formerly `middleware`).
 *
 * This only checks that a validly-signed session cookie exists — it is a fast
 * redirect for signed-out visitors, not the security boundary. Every page and
 * Server Action re-checks the user against the database (see `requireUser` and
 * `requireAdmin`), which is what actually enforces access.
 */
const PROTECTED_PREFIXES = ["/account"];
const ADMIN_PREFIXES = ["/admin"];
const ADMIN_PUBLIC = ["/admin/login"];

async function readSession(token: string | undefined) {
  if (!token) return null;
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return { id: payload.sub, role: String(payload.role ?? "CUSTOMER") };
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await readSession(request.cookies.get("amsah_session")?.value);

  const isAdminRoute =
    ADMIN_PREFIXES.some((prefix) => pathname.startsWith(prefix)) &&
    !ADMIN_PUBLIC.includes(pathname);

  if (isAdminRoute) {
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?redirectTo=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    if (session.role !== "ADMIN") {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix)) && !session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?redirectTo=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account", "/account/:path*", "/admin", "/admin/:path*"],
};
