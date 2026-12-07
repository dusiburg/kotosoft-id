"use server"

import type { OAuthSession } from "@/types";
import { cookies, headers } from "next/headers";
import { tryRefresh } from "@/actions/auth";
import {
  getClientForwardHeaders,
  isSafeHttpUrl,
  isValidSlugToken,
} from "@/lib/server-api";

export async function fetchSession(token: string): Promise<OAuthSession | null> {
  if (!token || !isValidSlugToken(token)) return null;
  try {
    const response = await fetch(
      `${process.env.KOTOSOFT_ID_API_URL}/oauth/session/${encodeURIComponent(token)}`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    return (await response.json()) as OAuthSession;
  } catch {
    return null;
  }
}

export async function Approve(
  session: string,
  allow: boolean,
  retried = false,
): Promise<string | null> {
  if (!session || !isValidSlugToken(session)) return null;

  try {
    const store = await cookies();
    const approvalCookieName = `oauth_approval_${session}`;
    const approvalToken = store.get(approvalCookieName)?.value;
    let accessToken = store.get("access_token")?.value;

    if (!approvalToken && !accessToken && store.has("refresh_token")) {
      const refreshed = await tryRefresh();
      if (refreshed) {
        accessToken = (await cookies()).get("access_token")?.value;
      }
    }

    if (!approvalToken && !accessToken) {
      return null;
    }

    const forwardHeaders = getClientForwardHeaders(await headers());
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/oauth/session/approve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...forwardHeaders,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({
        session,
        allow,
        ...(approvalToken ? { approval_token: approvalToken } : {}),
      }),
      cache: "no-store",
    });

    if ((response.status === 401 || response.status === 403) && !approvalToken && !retried) {
      const refreshed = await tryRefresh();
      if (refreshed) {
        return Approve(session, allow, true);
      }
    }

    if (!response.ok) return null;
    if (approvalToken) {
      store.delete(approvalCookieName);
    }

    const data = await response.json();
    if (typeof data.redirect_url === "string" && isSafeHttpUrl(data.redirect_url)) {
      return data.redirect_url;
    }
    return null;
  } catch {
    return null;
  }
}
