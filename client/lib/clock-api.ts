import { getApiUrl } from "@/lib/query-client";

export interface ClockUser {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "staff";
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface ClockMask {
  id: string;
  label: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ClockEntry {
  id: string;
  userId: string;
  displayName?: string;
  username?: string;
  maskId?: string | null;
  maskLabel: string;
  clockInAt: string;
  clockOutAt: string | null;
}

export interface ClockEntryChange {
  id: string;
  entryId: string;
  adminId: string | null;
  adminUsername: string;
  adminDisplayName: string;
  beforeValues: Pick<
    ClockEntry,
    "clockInAt" | "clockOutAt" | "maskId" | "maskLabel"
  >;
  afterValues: Pick<
    ClockEntry,
    "clockInAt" | "clockOutAt" | "maskId" | "maskLabel"
  >;
  changedAt: string;
}

export interface ClockSession {
  token: string;
  expiresAt: string;
  user: ClockUser;
}

export async function clockRequest<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const url = new URL(`/api/clock${path}`, getApiUrl());
  const response = await fetch(url, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    let message = response.statusText || "Request failed.";
    try {
      const payload = await response.json();
      if (typeof payload.error === "string") message = payload.error;
    } catch {
      // Keep the HTTP status text if the server did not return JSON.
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function clockRequestText(
  path: string,
  token?: string,
): Promise<string> {
  const url = new URL(`/api/clock${path}`, getApiUrl());
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    let message = response.statusText || "Request failed.";
    try {
      const payload = await response.json();
      if (typeof payload.error === "string") message = payload.error;
    } catch {
      // Keep the HTTP status text if the server did not return JSON.
    }
    throw new Error(message);
  }
  return response.text();
}
