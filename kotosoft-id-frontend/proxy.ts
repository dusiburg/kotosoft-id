import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/register", "/callback", "/oauth/error", "/callback/error"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasRefreshToken = request.cookies.has("refresh_token");
  const isPublicPath = PUBLIC_PATHS.includes(pathname);
  const session = request.nextUrl.searchParams.get("session");

  if (hasRefreshToken && session && pathname === "/login") {
    const accessToken = request.cookies.get("access_token")?.value;
    if (!accessToken) {
      return NextResponse.next();
    }
    try {
      const res = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/oauth/session/attach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ session }),
      });
      if (!res.ok) throw new Error("attach failed");
      const data = await res.json().catch(() => null);
      if (data?.redirect_url) {
        return NextResponse.redirect(new URL(data.redirect_url));
      }
    } catch (error) {
      console.error("Failed to attach session:", error);
      return NextResponse.redirect(new URL("/callback/error", request.url));
    }
    return NextResponse.redirect(new URL(`/consent?session=${session}`, request.url));
  }

  if (hasRefreshToken && (isPublicPath || pathname === "/")) {
    return NextResponse.redirect(new URL("/me", request.url));
  }

  if (!hasRefreshToken && !isPublicPath && !session || (!hasRefreshToken && pathname === "/")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};