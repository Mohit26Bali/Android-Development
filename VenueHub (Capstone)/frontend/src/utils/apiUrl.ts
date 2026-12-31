/**
 * apiUrl.ts: working out where the backend is, and tidying an address someone types.
 *
 * Layer:   util (pure functions: no React, no network)
 * Used by: services/config (the choice), useServerAddress (checking what was typed)
 * Why:     the backend address kept breaking whenever the PC's Wi-Fi address changed. Now the app decides in this order:
 *            1. an address the person typed in the app ("Server address"), saved on the phone
 *            2. on a development build: the machine that is serving the app (the dev server's host), on the backend port,
 *               because the backend nearly always runs on the same PC. This is right on any network with no setup.
 *            3. EXPO_PUBLIC_API_URL from the build (for a standalone app built for one fixed backend)
 *            4. the Android emulator's address for the host PC
 */

export const BACKEND_PORT = 8090;
export const EMULATOR_URL = `http://10.0.2.2:${BACKEND_PORT}`;

export type ApiUrlSource = "saved" | "dev-server" | "build" | "default";

/** "192.168.3.3:8085" or "exp://192.168.3.3:8085" gives "192.168.3.3"; nothing usable gives null. */
export function hostOf(hostUri: string | null | undefined): string | null {
  if (!hostUri) return null;
  const withoutScheme = hostUri.replace(/^[a-z+.-]+:\/\//i, "");
  const host = withoutScheme.split(/[/:?#]/)[0];
  return host.length > 0 ? host : null;
}

/** "192.168.3.3", "192.168.3.3:8090", "http://pc-name:8090/" become "http://host:port" (port 8090 when missing). Junk gives null. */
export function normalizeServerAddress(text: string): string | null {
  const trimmed = text.trim().replace(/\/+$/, "");
  if (trimmed.length === 0) return null;
  const match = /^(https?):\/\/(.+)$/i.exec(trimmed);
  const scheme = match ? match[1].toLowerCase() : "http";
  const rest = match ? match[2] : trimmed;
  const parts = /^([A-Za-z0-9.-]+)(?::(\d{2,5}))?$/.exec(rest);
  if (!parts) return null;
  const port = parts[2] ? Number(parts[2]) : BACKEND_PORT;
  if (port < 1 || port > 65535) return null;
  return `${scheme}://${parts[1]}:${port}`;
}

interface Inputs {
  saved: string | null;
  /** The host serving the app on a development build (from the dev server), or null. */
  devHost: string | null;
  env: string | undefined;
}

export function resolveApiUrl({ saved, devHost, env }: Inputs): { url: string; source: ApiUrlSource } {
  if (saved) return { url: saved, source: "saved" };
  if (devHost) return { url: `http://${devHost}:${BACKEND_PORT}`, source: "dev-server" };
  if (env && env.trim().length > 0) return { url: env.trim().replace(/\/+$/, ""), source: "build" };
  return { url: EMULATOR_URL, source: "default" };
}
