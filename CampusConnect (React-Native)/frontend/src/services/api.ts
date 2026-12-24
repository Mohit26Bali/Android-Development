// The only file that talks HTTP. It handles the address, the sign-in token, JSON and a timeout,
// and turns every failure into an ApiError.
import { useSession } from "../state/sessionStore";
import { ApiError } from "./ApiError";
import { serverUrl } from "./config";

const TIMEOUT_MS = 8000;

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface Options {
  /** required: only for signed-in users. optional: sent along if signed in, but works for guests too. */
  auth?: "required" | "optional";
  base?: string;
  timeout?: number;
}

export async function request<T>(method: Method, path: string, body?: unknown, { auth, base, timeout }: Options = {}): Promise<T> {
  const token = auth ? useSession.getState().token : null;
  const { status, text } = await send(method, `${base ?? serverUrl()}/api${path}`, body, token, timeout);

  if (status === 401 && token) {
    // The sign-in is no longer valid (expired, or the account is gone)
    if (useSession.getState().token === token) useSession.getState().signOut();
    if (auth === "optional") return request<T>(method, path, body, { base });
    throw new ApiError(401, "Your sign-in has ended. Please sign in again.");
  }
  if (status === 204) return undefined as T;
  const data = parse(text) as { message?: string; fieldErrors?: Record<string, string> } | null;
  if (status < 200 || status >= 300) {
    throw new ApiError(status, data?.message ?? "The server could not complete the request.", data?.fieldErrors);
  }
  if (data === null) throw new ApiError(status, "The server sent an answer the app does not understand.");
  return data as T;
}

async function send(method: Method, url: string, body: unknown, token: string | null, timeout = TIMEOUT_MS) {
  const photo = body instanceof Uint8Array;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": photo ? "image/jpeg" : "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: photo ? (body as Uint8Array<ArrayBuffer>) : body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    return { status: response.status, text: await response.text() };
  } catch {
    throw new ApiError(0, "Cannot reach the server.");
  } finally {
    clearTimeout(timer);
  }
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null; // for example an HTML error page
  }
}
