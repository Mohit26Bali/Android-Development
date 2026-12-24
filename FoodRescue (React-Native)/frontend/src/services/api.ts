import { API_URL, REQUEST_TIMEOUT_MS } from "./config";
import { ApiError } from "./ApiError";

// The one place that talks HTTP: base URL, token, JSON and error mapping.
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Called when the server rejects the saved token (expired login). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

type Method = "GET" | "POST" | "PATCH";

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    const data = text ? safeParse(text) : null;

    if (!response.ok) {
      if (response.status === 401 && authToken) onUnauthorized?.();
      throw new ApiError(
        response.status,
        readMessage(response.status, data),
        data?.fieldErrors ?? {}
      );
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, "Cannot reach the server. Check that the backend is running and the phone is on the same Wi-Fi.");
  } finally {
    clearTimeout(timer);
  }
}

function safeParse(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function readMessage(status: number, data: any): string {
  if (data?.message) return data.message;
  if (status === 401) return "Please log in again.";
  if (status === 403) return "You are not allowed to do that.";
  return "The server could not complete the request.";
}
