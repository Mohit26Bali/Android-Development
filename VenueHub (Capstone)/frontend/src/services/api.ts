/**
 * api.ts: the one place in the app that makes HTTP calls to the backend.
 *
 * Layer:   service (the only layer allowed to touch the network)
 * Uses:    config.ts (address, prefix, timeout), ApiError.ts (how failures are reported)
 * Used by: every other service (authService, healthService, and later facility and booking services)
 * Why:     one function means one set of rules everywhere: the base address, the login token header,
 *          JSON in and out (or raw bytes for a photo upload), a timeout, and every failure turned into an ApiError with a readable message.
 *          Screens and hooks never call `fetch` themselves.
 */
import { ApiError } from "./ApiError";
import { API_PREFIX, getApiUrl, REQUEST_TIMEOUT_MS } from "./config";

// --- Login token -------------------------------------------------------------------
// Kept in memory. AuthContext sets it after sign-in (or when the saved login is restored) and clears it on sign-out.
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

/** Called when the backend rejects our token with 401 (the login expired). AuthContext signs the person out. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// --- Request ------------------------------------------------------------------------
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// The error JSON the backend always sends: { status, message, fieldErrors }.
interface ErrorBody {
  message?: string;
  fieldErrors?: Record<string, string>;
}

/**
 * Calls the backend and returns the answer as type T.
 * `path` starts after the version prefix, e.g. "/auth/login". Throws an ApiError on any failure.
 */
// Raw bytes (a photo upload) are sent as they are, with the type the caller names. Everything else is JSON.
const isBytes = (body: unknown): body is Uint8Array => body instanceof Uint8Array;

export async function request<T>(method: Method, path: string, body?: unknown, timeoutMs: number = REQUEST_TIMEOUT_MS, bytesType?: string): Promise<T> {
  // AbortController lets us cancel the call if the server does not answer in time.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${getApiUrl()}${API_PREFIX}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        // The backend refuses a body without this header (415), so it is sent only with a body.
        ...(body !== undefined ? { "Content-Type": isBytes(body) ? (bytesType ?? "application/octet-stream") : "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: (body === undefined ? undefined : isBytes(body) ? body : JSON.stringify(body)) as BodyInit | undefined, // Expo's fetch also accepts bytes; the type lists omit it
      signal: controller.signal,
    });

    // Read as text first: an empty body (204) or a non-JSON answer must not crash the app.
    const text = await response.text();
    const data = text ? parseJson(text) : null;

    if (!response.ok) {
      const errorBody = (data ?? {}) as ErrorBody;
      // A 401 while we hold a token means the login expired. Two kinds of 401 are NOT that: a wrong password at sign-in (there
      // is no token yet), and a wrong CURRENT password while changing it. The second comes with a field error (the server names
      // the field), whereas an expired login has none. Signing someone out for mistyping a password would be wrong.
      if (response.status === 401 && authToken && Object.keys(errorBody.fieldErrors ?? {}).length === 0) onUnauthorized?.();
      throw new ApiError(response.status, errorBody.message ?? fallbackMessage(response.status), errorBody.fieldErrors ?? {});
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // fetch itself failed: no answer at all, or our timeout cancelled the call.
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(0, "The server took too long to answer. Please try again.", {}, "timeout after " + timeoutMs + " ms");
    }
    throw new ApiError(0, "We could not reach VenueHub. Check your internet connection and try again.", {}, error instanceof Error ? error.message : String(error));
  } finally {
    clearTimeout(timer); // always stop the timer, even after an error
  }
}

// JSON.parse that returns null instead of throwing.
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Used only when the backend's answer had no message of its own.
function fallbackMessage(status: number): string {
  if (status === 401) return "Please sign in again.";
  if (status === 403) return "You are not allowed to do that.";
  return "The server could not complete the request.";
}
