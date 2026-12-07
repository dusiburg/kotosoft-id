import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookieConfig } from "@/lib/cookie-config";
import { getClientForwardHeaders, isValidSlugToken, refreshTokenPair } from "@/lib/server-api";

const PUBLIC_PATHS = ["/login", "/register", "/callback", "/oauth/error", "/callback/error"];
const ERROR_PATHS = ["/oauth/error", "/callback/error"];

function applyRefreshedCookies(
  res: NextResponse,
  tokens: { access_token: string; refresh_token: string; expires_in: number },
) {
  res.cookies.set("access_token", tokens.access_token, {
    ...cookieConfig,
    path: "/",
    maxAge: tokens.expires_in,
  });
  res.cookies.set("refresh_token", tokens.refresh_token, {
    ...cookieConfig,
    path: "/",
    maxAge: tokens.expires_in * 7,
  });
}

function clearAuthCookies(res: NextResponse) {
  res.cookies.delete("access_token");
  res.cookies.delete("refresh_token");
}

function buildForwardedHeaders(
  request: NextRequest,
  tokens: { access_token: string; refresh_token: string },
): Headers {
  const requestHeaders = new Headers(request.headers);
  const cookieMap = new Map(request.cookies.getAll().map((c) => [c.name, c.value]));
  cookieMap.set("access_token", tokens.access_token);
  cookieMap.set("refresh_token", tokens.refresh_token);
  requestHeaders.set(
    "cookie",
    Array.from(cookieMap.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; "),
  );
  return requestHeaders;
}

async function isAccessTokenValid(accessToken: string, forwardHeaders: Record<string, string>): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...forwardHeaders,
      },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const refreshToken = request.cookies.get("refresh_token")?.value;
  const hasRefreshToken = Boolean(refreshToken);
  const accessToken = request.cookies.get("access_token")?.value;
  const isPublicPath = PUBLIC_PATHS.includes(pathname);
  const isErrorPath = ERROR_PATHS.includes(pathname);
  const session = request.nextUrl.searchParams.get("session");
  const forwardHeaders = getClientForwardHeaders(request.headers);

  if (isErrorPath) {
    return NextResponse.next();
  }

  // Handle OAuth session entry when the user already has a browser session.
  // Never call /oauth/session/attach on GET: redirect to /consent so approval
  // requires an explicit POST Server Action click.
  if (hasRefreshToken && session && (pathname === "/login" || pathname === "/oauth")) {
    if (!isValidSlugToken(session)) {
      return NextResponse.redirect(new URL("/oauth/error", request.url));
    }

    const consentUrl = new URL(`/consent?session=${encodeURIComponent(session)}`, request.url);

    if (accessToken && (await isAccessTokenValid(accessToken, forwardHeaders))) {
      return NextResponse.redirect(consentUrl);
    }

    const refreshed = await refreshTokenPair(refreshToken!, forwardHeaders);
    if (refreshed) {
      const res = NextResponse.redirect(consentUrl);
      applyRefreshedCookies(res, refreshed);
      return res;
    }

    const res =
      pathname === "/oauth"
        ? NextResponse.redirect(new URL(`/login?session=${encodeURIComponent(session)}`, request.url))
        : NextResponse.next();
    clearAuthCookies(res);
    return res;
  }

  if (hasRefreshToken && (isPublicPath || pathname === "/")) {
    return NextResponse.redirect(new URL("/me", request.url));
  }

  if ((!hasRefreshToken && !isPublicPath && !session) || (!hasRefreshToken && pathname === "/")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (hasRefreshToken && (pathname.startsWith("/me") || pathname === "/consent")) {
    const valid = accessToken ? await isAccessTokenValid(accessToken, forwardHeaders) : false;
    if (!valid) {
      const refreshed = await refreshTokenPair(refreshToken!, forwardHeaders);
      if (refreshed) {
        const res = NextResponse.next({
          request: { headers: buildForwardedHeaders(request, refreshed) },
        });
        applyRefreshedCookies(res, refreshed);
        return res;
      }

      if (pathname.startsWith("/me")) {
        const res = NextResponse.redirect(new URL("/api/auth/initiate", request.url));
        clearAuthCookies(res);
        return res;
      }

      if (session && isValidSlugToken(session)) {
        const res = NextResponse.redirect(
          new URL(`/login?session=${encodeURIComponent(session)}`, request.url),
        );
        clearAuthCookies(res);
        return res;
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
