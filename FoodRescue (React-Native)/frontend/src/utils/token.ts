// Reads the expiry time out of a login token (JWT) so the app can tell, without asking
// the server, whether a saved login is still valid.
//
// A JWT looks like  header.payload.signature  (three parts joined by dots).
// The payload is JSON encoded as base64url, and it contains "exp": the expiry time in
// seconds since 1970. We only read it here; the backend still checks the signature.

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

/** True when the token is expired, about to expire, or not readable at all. */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  try {
    const payload = JSON.parse(decodeBase64Url(token.split(".")[1]));
    if (typeof payload.exp !== "number") return true;
    return payload.exp - SAFETY_MARGIN_SECONDS <= nowMs / 1000;
  } catch {
    return true; // anything we cannot read is treated as "not valid"
  }
}
