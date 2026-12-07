"use server"

import type { User } from "@/types";
import { getTranslations } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cookieConfig } from "@/lib/cookie-config";
import {
  getClientForwardHeaders,
  refreshTokenPair,
  serverBasicAuthHeader,
} from "@/lib/server-api";

export async function serverBasicAuth() {
  return serverBasicAuthHeader();
}

export async function setTokens(accessToken: string, refreshToken: string, ttl: number) {
  const store = await cookies();
  store.set("access_token", accessToken, { ...cookieConfig, path: "/", maxAge: ttl });
  store.set("refresh_token", refreshToken, { ...cookieConfig, path: "/", maxAge: ttl * 7 });
}

export async function clearTokens() {
  const store = await cookies();
  store.delete("access_token");
  store.delete("refresh_token");
}

export async function tryRefresh(): Promise<boolean> {
  const store = await cookies();
  const refreshToken = store.get("refresh_token")?.value;
  if (!refreshToken) return false;

  const forwardHeaders = getClientForwardHeaders(await headers());
  const refreshed = await refreshTokenPair(refreshToken, forwardHeaders);
  if (!refreshed) return false;

  await setTokens(refreshed.access_token, refreshed.refresh_token, refreshed.expires_in);
  return true;
}

export async function SessionLogin(
  session: string,
  email: string,
  password: string,
): Promise<{ success: boolean; redirectURL?: string; expired?: boolean; message?: string }> {
  const t = await getTranslations("errors");

  if (!session || !email || !password) {
    return { success: false, message: t("invalidCredentialsError") };
  }

  try {
    const forwardHeaders = getClientForwardHeaders(await headers());
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/oauth/session/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...forwardHeaders,
      },
      body: JSON.stringify({ session, email, password }),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      if (data.error === "invalid_grant") return { success: false, expired: true };
      return { success: false, message: t("invalidCredentialsError") };
    }

    if (data.approval_token) {
      const store = await cookies();
      store.set(`oauth_approval_${session}`, data.approval_token, {
        ...cookieConfig,
        path: "/",
        maxAge: 60 * 10,
      });
    }

    if (data.redirect_url) return { success: true, redirectURL: data.redirect_url };
    return { success: true };
  } catch {
    return { success: false, message: t("serverError") };
  }
}

export async function fetchUser(): Promise<User | null> {
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;
  if (!accessToken) return null;

  try {
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

    if (!response.ok) return null;
    return (await response.json()) as User;
  } catch {
    return null;
  }
}

export async function updateUser(
  first_name: string,
  second_name: string,
  birth_date: string,
  retried = false,
): Promise<User | null> {
  const store = await cookies();
  const accessToken = store.get("access_token")?.value;
  if (!accessToken) return null;

  let formattedDate: string | undefined;
  if (birth_date) {
    const datePart = birth_date.split("T")[0];
    if (datePart) formattedDate = `${datePart}T00:00:00Z`;
  }

  try {
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/me`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        first_name,
        second_name,
        ...(formattedDate && { birth_date: formattedDate }),
      }),
      cache: "no-store",
    });

    if (response.status === 401 && !retried) {
      const refreshed = await tryRefresh();
      if (!refreshed) {
        await clearTokens();
        return null;
      }
      return updateUser(first_name, second_name, birth_date, true);
    }

    if (!response.ok) return null;
    return (await response.json()) as User;
  } catch {
    return null;
  }
}

export async function registerUser(
  email: string,
  password: string,
  first_name: string,
  second_name: string,
  sex: string,
): Promise<{ success: boolean; redirectURL?: string; expired?: boolean; message?: string }> {
  const t = await getTranslations("errors");
  if (!email || !password) return { success: false, message: t("allFieldsRequired") };

  try {
    const forwardHeaders = getClientForwardHeaders(await headers());
    const response = await fetch(`${process.env.KOTOSOFT_ID_API_URL}/api/v1/auth/register`, {
      method: "POST",
      headers: {
        Authorization: await serverBasicAuth(),
        "Content-Type": "application/json",
        ...forwardHeaders,
      },
      body: JSON.stringify({
        email,
        password,
        first_name,
        second_name,
        sex,
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status == 409) return { success: false, message: t("emailAlreadyExistsError") };
      return { success: false, message: t("serverError") };
    }
    return { success: true };
  } catch {
    return { success: false, message: t("serverError") };
  }
}

export async function Logout() {
  await clearTokens();
  redirect("/login");
}
