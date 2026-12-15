import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, canOpenPath, isRole } from "@/lib/security/rbac";
import { verifyToken } from "@/lib/security/token";

/**
 * Edge middleware:
 *  1. Per-request CSP nonce (scripts run only with the nonce; no inline injection).
 *  2. Page-level RBAC for /dashboard/* from the signed session cookie.
 *     Route handlers re-check the session against the store (revocation) on every API call.
 *  3. CSRF defence for state-changing API calls: same-origin only.
 */

interface SessionClaims {
  uid: string;
  role: string;
  exp: number;
}

function csp(nonce: string, dev: boolean, https: boolean) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

function sameOrigin(req: NextRequest): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = req.headers.get("origin");
  if (!origin) return site === "same-origin" || site === null; // non-browser clients still need a valid session
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const dev = process.env.NODE_ENV !== "production";

  // --- API: CSRF / origin check on unsafe methods ---
  if (pathname.startsWith("/api/")) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !sameOrigin(req)) {
      return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
    }
    return NextResponse.next();
  }

  // --- Pages: RBAC on /dashboard ---
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const secret = process.env.SESSION_SECRET ?? "";
    const claims = secret.length >= 32 ? await verifyToken<SessionClaims>(req.cookies.get("vf_session")?.value, secret, "session") : null;
    if (!claims || !isRole(claims.role)) {
      const url = req.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      url.searchParams.set("signin", "1");
      return NextResponse.redirect(url);
    }
    if (!canOpenPath(claims.role, pathname)) {
      const url = req.nextUrl.clone();
      url.pathname = ROLE_HOME[claims.role];
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const https = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const policy = csp(nonce, dev, https);
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("Content-Security-Policy", policy);
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};
