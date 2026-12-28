/**
 * base64.ts: turns base64 text into bytes.
 *
 * Layer:   util (pure function: no React, no network, so it can be tested)
 * Used by: utils/photoUpload.ts
 * Why:     the photo picker hands over the chosen picture as base64 text, and the backend wants the raw bytes. React
 *          Native has no built-in decoder that works everywhere, and this one is a few lines.
 */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function decodeBase64(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, ""); // drops "=" padding, spaces and line breaks
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let out = 0;
  for (let i = 0; i < clean.length; i++) {
    buffer = (buffer << 6) | ALPHABET.indexOf(clean[i]);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[out++] = (buffer >> bits) & 0xff;
    }
  }
  return bytes.subarray(0, out);
}
