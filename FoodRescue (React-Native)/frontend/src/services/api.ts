// The one place that talks HTTP to the backend. Every service file calls `request`.
// It takes care of: the base address, the login token, JSON, a timeout, and turning
// every failure into an ApiError with a message people can read.
import { API_URL, REQUEST_TIMEOUT_MS } from "./config";
import { ApiError } from "./ApiError";

// --- Login token -----------------------------------------------------------------
// Kept in memory. The login screen/context sets it after login and clears it on logout.
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

// Called when the backend rejects our token with 401 (the login expired after 1 hour).
// The app registers a function here that logs the user out and shows the login screen.
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// --- Request ---------------------------------------------------------------------
type Method = "GET" | "POST" | "PUT" | "PATCH";

// Raw bytes (a photo upload) are sent as they are, with the type the caller names. Everything else is JSON.
const isBytes = (body: unknown): body is Uint8Array => body instanceof Uint8Array;

// The error JSON the backend always sends: { status, message, fieldErrors }.
interface ErrorBody {
  message?: string;
  fieldErrors?: Record<string, string>;
}

export async function request<T>(method: Method, path: string, body?: unknown, timeoutMs: number = REQUEST_TIMEOUT_MS, bytesType?: string): Promise<T> {
  // AbortController lets us cancel the request if the server does not answer in time.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        // The backend refuses a body without this header (415), so only send it with a body.
        ...(body !== undefined ? { "Content-Type": isBytes(body) ? (bytesType ?? "application/octet-stream") : "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: (body === undefined ? undefined : isBytes(body) ? body : JSON.stringify(body)) as BodyInit | undefined, // Expo's fetch also accepts bytes; the type lists omit it
      signal: controller.signal,
    });

    // Read as text first: an empty body or a non-JSON answer (for example an HTML error
    // page from a proxy) must not crash the app.
    const text = await response.text();
    const data = text ? parseJson(text) : null;

    if (!response.ok) {
      // A 401 while we hold a token means the login expired: tell the app to log out.
      // (A wrong password at login is also 401, but then we have no token yet.)
      if (response.status === 401 && authToken) onUnauthorized?.();
      const errorBody = (data ?? {}) as ErrorBody;
      throw new ApiError(response.status, readMessage(response.status, errorBody), errorBody.fieldErrors ?? {});
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    // fetch itself failed: the server could not be reached, or the timeout cancelled the call.
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(0, "The server took too long to answer. Please try again.");
    }
    throw new ApiError(
      0,
      "Cannot reach the server. Check that the backend is running and the phone is on the same Wi-Fi."
    );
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

// Prefer the backend's own message. Fall back to a sensible text if the body had none.
function readMessage(status: number, body: ErrorBody): string {
  if (body.message) return body.message;
  if (status === 401) return "Please log in again.";
  if (status === 403) return "You are not allowed to do that.";
  return "The server could not complete the request.";
}
