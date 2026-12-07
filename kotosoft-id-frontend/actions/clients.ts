"use server"

import type { CreatedOAuthClient, OAuthClient } from "@/types";
import { getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import { tryRefresh, clearTokens } from "@/actions/auth";
import { isValidUUID } from "@/lib/server-api";

interface CreateClientPayload {
  name: string;
  redirect_uris: string[];
  grant_types: string[];
  scopes: string[];
}

interface UpdateClientPayload {
  name: string;
  redirect_uris: string[];
  scopes: string[];
}

export async function fetchOAuthClients(): Promise<OAuthClient[] | []> {
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;
  if (!accessToken) return [];

  try {
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/clients`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!response.ok) return [];
    return ((await response.json()) as OAuthClient[]) ?? [];
  } catch {
    return [];
  }
}

export async function createClient(
  payload: CreateClientPayload,
  retried = false,
): Promise<{ success: boolean; client?: CreatedOAuthClient; message?: string }> {
  const t = await getTranslations("errors");
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;

  if (!payload.name || payload.redirect_uris.length === 0) {
    return { success: false, message: t("allFieldsRequired") };
  }
  if (!accessToken) {
    return { success: false, message: t("serverError") };
  }

  try {
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/clients`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (response.status === 401 && !retried) {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        await clearTokens();
        return { success: false, message: t("serverError") };
      }
      return createClient(payload, true);
    }

    if (response.status === 400) return { success: false, message: t("invalidInputError") };
    if (!response.ok) return { success: false, message: t("serverError") };

    const client = (await response.json()) as CreatedOAuthClient;
    return { success: true, client };
  } catch {
    return { success: false, message: t("serverError") };
  }
}

export async function updateClient(
  id: string,
  payload: UpdateClientPayload,
  retried = false,
): Promise<{ success: boolean; client?: OAuthClient; message?: string }> {
  const t = await getTranslations("errors");
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;

  if (!id || !isValidUUID(id) || !payload.name || payload.redirect_uris.length === 0) {
    return { success: false, message: t("allFieldsRequired") };
  }
  if (!accessToken) {
    return { success: false, message: t("serverError") };
  }

  try {
    const response = await fetch(
      `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/clients/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );

    if (response.status === 401 && !retried) {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        await clearTokens();
        return { success: false, message: t("serverError") };
      }
      return updateClient(id, payload, true);
    }

    if (response.status === 400) return { success: false, message: t("invalidInputError") };
    if (response.status === 404) return { success: false, message: t("notFoundError") };
    if (!response.ok) return { success: false, message: t("serverError") };

    const client = (await response.json()) as OAuthClient;
    return { success: true, client };
  } catch {
    return { success: false, message: t("serverError") };
  }
}

export async function deleteClient(
  id: string,
  retried = false,
): Promise<{ success: boolean; message?: string }> {
  const t = await getTranslations("errors");
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;

  if (!id || !isValidUUID(id) || !accessToken) {
    return { success: false, message: t("serverError") };
  }

  try {
    const response = await fetch(
      `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/clients/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    if (response.status === 401 && !retried) {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        await clearTokens();
        return { success: false, message: t("serverError") };
      }
      return deleteClient(id, true);
    }

    if (!response.ok) return { success: false, message: t("serverError") };
    return { success: true };
  } catch {
    return { success: false, message: t("serverError") };
  }
}
