"use server"

import { Consent } from "@/types";
import { cookies } from "next/headers";
import { clearTokens, tryRefresh } from "@/actions/auth";
import { isValidSlugToken } from "@/lib/server-api";

export async function fetchConsents(): Promise<Consent[] | []> {
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;
  if (!accessToken) return [];

  try {
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/me/consents`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) return [];

    const consents = (await response.json()) as Consent[];
    consents?.forEach((consent: Consent) => {
      consent.isRevokable = consent.client_id !== process.env.CLIENT_ID;
    });

    return consents ?? [];
  } catch {
    return [];
  }
}

export async function revokeConsent(clientId: string, retried = false) {
  if (!clientId || !isValidSlugToken(clientId)) {
    return { success: false };
  }

  const store = await cookies();
  const accessToken = store.get("access_token")?.value;
  if (!accessToken) {
    return { success: false };
  }

  try {
    const response = await fetch(
      `${process.env.KOTOSOFT_ID_API_URL}/api/v1/me/consent/${encodeURIComponent(clientId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      },
    );

    if (response.status === 401 && !retried) {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        await clearTokens();
        return { success: false };
      }
      return revokeConsent(clientId, true);
    }

    if (!response.ok) {
      return { success: false };
    }

    return { success: true };
  } catch {
    return { success: false };
  }
}
