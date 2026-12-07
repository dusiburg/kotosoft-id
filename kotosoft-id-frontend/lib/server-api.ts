export interface RefreshedTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

const inFlightRefreshes = new Map<string, Promise<RefreshedTokens | null>>();

export function serverBasicAuthHeader(): string {
  return (
    "Basic " +
    Buffer.from(`${process.env.CLIENT_ID}:${process.env.CLIENT_SECRET}`).toString("base64")
  );
}

export function getClientForwardHeaders(incomingHeaders: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const xff = incomingHeaders.get("x-forwarded-for");
  const xri = incomingHeaders.get("x-real-ip");
  if (xff) {
    out["X-Forwarded-For"] = xff;
  } else if (xri) {
    out["X-Forwarded-For"] = xri;
  }
  if (xri) {
    out["X-Real-IP"] = xri;
  }
  return out;
}

export async function refreshTokenPair(
  refreshToken: string,
  forwardHeaders: Record<string, string> = {},
): Promise<RefreshedTokens | null> {
  if (!refreshToken) return null;

  const existing = inFlightRefreshes.get(refreshToken);
  if (existing) return existing;

  const promise = (async (): Promise<RefreshedTokens | null> => {
    try {
      const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/oauth/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: serverBasicAuthHeader(),
          ...forwardHeaders,
        },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }).toString(),
        cache: "no-store",
      });

      if (!response.ok) return null;
      const data = (await response.json()) as Partial<RefreshedTokens>;
      if (!data.access_token || !data.refresh_token || typeof data.expires_in !== "number") {
        return null;
      }
      return {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_in: data.expires_in,
      };
    } catch {
      return null;
    } finally {
      inFlightRefreshes.delete(refreshToken);
    }
  })();

  inFlightRefreshes.set(refreshToken, promise);
  return promise;
}

export function isValidUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function isValidSlugToken(value: string): boolean {
  return /^[A-Za-z0-9._-]{1,256}$/.test(value) && !value.includes("..");
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}
