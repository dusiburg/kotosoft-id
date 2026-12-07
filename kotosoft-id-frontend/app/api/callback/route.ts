import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { setTokens, serverBasicAuth } from "@/actions/auth";
import { getClientForwardHeaders } from "@/lib/server-api";
import { type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  if (!code) redirect("/callback/error");

  const store = await cookies();
  const codeVerifier = store.get("pkce_verifier")?.value;
  const savedState = store.get("oauth_state")?.value;

  if (!codeVerifier || returnedState !== savedState) redirect("/callback/error");

  store.delete("pkce_verifier");
  store.delete("oauth_state");

  try {
    const forwardHeaders = getClientForwardHeaders(request.headers);
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: await serverBasicAuth(),
        ...forwardHeaders,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${process.env.PUBLIC_URL}/api/callback`,
        code_verifier: codeVerifier,
      }).toString(),
      cache: "no-store",
    });

    if (!response.ok) redirect("/callback/error");

    const data = await response.json();
    await setTokens(data.access_token, data.refresh_token, data.expires_in);
  } catch {
    redirect("/callback/error");
  }

  redirect("/");
}