import { API_BASE_URL } from "./api";
import type { LoginRequest, AuthResponse } from "../types/auth";

// The backend answers errors as {"error": "message"}; show only the message
async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.error === "string" && body.error) {
      return body.error;
    }
  } catch {
    // the body was not JSON
  }
  return fallback;
}

export async function login(credentials: LoginRequest): Promise<AuthResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });
  } catch {
    // no connection, wrong address or the server is not running
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? "Invalid email or password."
        : "Login failed. Please try again.";
    throw new Error(await readError(response, fallback));
  }

  const data: AuthResponse = await response.json();

  return data;
}
