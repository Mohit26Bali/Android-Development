import Constants from "expo-constants";
import { Platform } from "react-native";

// QuickCart backend runs on port 8080 on your computer, unless another program
// already uses 8080. Then start the backend with a different PORT and start
// Expo with the same number in EXPO_PUBLIC_API_PORT (see the README).
//  - Browser: the backend is "localhost".
//  - Expo Go on a phone: Expo already knows your computer's address (it is
//    the one in the QR code, like 192.168.3.13:8082), so reuse it.
//  - Android emulator without Expo's address: 10.0.2.2 reaches the computer.
function findHost(): string {
  if (Platform.OS === "web") {
    return "localhost";
  }

  const expoAddress = Constants.expoConfig?.hostUri; // e.g. "192.168.3.13:8082"
  if (expoAddress) {
    return expoAddress.split(":")[0];
  }

  return "10.0.2.2";
}

const API_PORT = process.env.EXPO_PUBLIC_API_PORT ?? "8080";

export const API_BASE_URL = `http://${findHost()}:${API_PORT}/api`;

// Thrown when there is no valid login (no token, or the server answered 401),
// so a screen can send the user back to the login screen.
export class SessionExpiredError extends Error {}

// Turns a failed answer into a short message. The backend sends errors as
// JSON like {"error":"Not enough stock"}, so show just the words.
export async function readError(
  response: Response,
  fallback: string,
): Promise<string> {
  const text = await response.text();
  try {
    const body = JSON.parse(text);
    // Validation errors: {"error":"Validation failed","fields":{"price":"must be greater than 0.0"}}
    if (body?.fields && typeof body.fields === "object") {
      const lines = Object.entries(body.fields).map(
        ([field, message]) => `${field}: ${message}`,
      );
      if (lines.length > 0) return lines.join("\n");
    }
    if (typeof body?.error === "string") return body.error;
    if (typeof body?.message === "string") return body.message;
  } catch {
    // not JSON: use the text below
  }
  return text || fallback;
}
