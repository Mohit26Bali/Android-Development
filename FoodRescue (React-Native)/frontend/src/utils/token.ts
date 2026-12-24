// Reads facts out of a login token (JWT) without asking the server.
//
// A JWT looks like  header.payload.signature  (three parts joined by dots).
// The payload is JSON encoded as base64url. It holds, among others:
//   "exp": the expiry time in seconds since 1970
//   "sub": the user's email
// We only READ it here. The backend still checks the signature on every request,
// so nothing in the app can be trusted just because the token says so.

// Treat a token as expired a little early so it does not run out in the middle of a request.
const SAFETY_MARGIN_SECONDS = 30;

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

// base64url -> text. Written by hand so it works on every phone without extra packages.
function decodeBase64Url(input: string): string {
  const clean = input.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  let out = "";
  for (const char of clean) {
    const index = BASE64.indexOf(char);
    if (index < 0) throw new Error("not base64");
    value = (value << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((value >> bits) & 0xff);
    }
  }
  return out;
}

// The payload as an object, or null when the token cannot be read.
function readPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = JSON.parse(decodeBase64Url(token.split(".")[1]));
    return payload !== null && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

/** True when the token is expired, about to expire, or not readable at all. */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  const exp = readPayload(token)?.exp;
  if (typeof exp !== "number") return true;
  return exp - SAFETY_MARGIN_SECONDS <= nowMs / 1000;
}

/** The email the token was issued for, or null. */
export function emailFromToken(token: string): string | null {
  const sub = readPayload(token)?.sub;
  return typeof sub === "string" && sub.length > 0 ? sub : null;
}
