"use server"

import type { Permission, Position } from "@/types"
import { cookies } from "next/headers"

async function getAccessToken(): Promise<string | null> {
  const store = await cookies()
  return store.get("access_token")?.value ?? null
}

async function authHeaders(locale?: string): Promise<HeadersInit> {
  const token = await getAccessToken()
  return {
    Authorization: `Bearer ${token}`,
    "Accept-Language": locale ?? "en",
  }
}

export async function getMyPositions(locale?: string): Promise<Position[]> {
  const token = await getAccessToken()
  if (!token) return []

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/me/positions`,
    { headers: await authHeaders(locale), cache: "no-store" }
  )

  if (!response.ok) return []
  return (await response.json()) as Position[]
}

export async function listAllPositions(locale?: string): Promise<Position[] | null> {
  const token = await getAccessToken()
  if (!token) return null

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/positions`,
    { headers: await authHeaders(locale), cache: "no-store" }
  )

  if (response.status === 403) return null
  if (!response.ok) return null
  return (await response.json()) as Position[]
}

export async function upsertPosition(
  code: string,
  name: string,
  locale: string,
  description?: string | null
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/positions`,
    {
      method: "POST",
      headers: { ...(await authHeaders(locale)), "Content-Type": "application/json" },
      body: JSON.stringify({ code, name, ...(description ? { description } : {}) }),
    }
  )

  return { success: response.ok }
}

export async function createPermission(
  code: string,
  description?: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/permissions`,
    {
      method: "POST",
      headers: {
        ...(await authHeaders()),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
        ...(description ? { description } : {}),
      }),
    }
  )

  return { success: response.ok }
}

export async function updatePermission(
  code: string,
  description?: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/permissions/${code}`,
    {
      method: "PUT",
      headers: {
        ...(await authHeaders()),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(description ? { description } : {}),
      }),
    }
  )

  return { success: response.ok }
}

export async function deletePermission(
  code: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/permissions/${code}`,
    {
      method: "DELETE",
      headers: await authHeaders(),
    }
  )

  return { success: response.ok }
}

export async function listAllPermissions(): Promise<Permission[]> {
  const token = await getAccessToken()
  if (!token) return []

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/permissions`,
    { headers: await authHeaders(), cache: "no-store" }
  )

  if (!response.ok) return []
  return (await response.json()) as Permission[]
}

export async function addPermissionToPosition(
  positionCode: string,
  permissionCode: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/positions/${positionCode}/permissions`,
    {
      method: "POST",
      headers: { ...(await authHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({ permission_code: permissionCode }),
    }
  )

  return { success: response.ok }
}

export async function removePermissionFromPosition(
  positionCode: string,
  permissionCode: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/positions/${positionCode}/permissions/${permissionCode}`,
    { method: "DELETE", headers: await authHeaders() }
  )

  return { success: response.ok }
}

export async function assignPosition(
  userId: string,
  positionCode: string,
  validFrom?: string,
  validTo?: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/users/${userId}/positions`,
    {
      method: "POST",
      headers: { ...(await authHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({
        position_code: positionCode,
        ...(validFrom ? { valid_from: validFrom } : {}),
        ...(validTo ? { valid_to: validTo } : {}),
      }),
    }
  )

  return { success: response.ok }
}

export async function revokePosition(
  userId: string,
  positionCode: string
): Promise<{ success: boolean }> {
  const token = await getAccessToken()
  if (!token) return { success: false }

  const response = await fetch(
    `${process.env.KOTOSOFT_ID_API_URL}/api/v1/admin/users/${userId}/positions/${positionCode}`,
    { method: "DELETE", headers: await authHeaders() }
  )

  return { success: response.ok }
}