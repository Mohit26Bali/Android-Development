import type { AuthResponse, LoginRequest } from "../types/auth";
import { API_BASE_URL } from "./api";
import { saveToken, saveUser } from "./tokenService";

export async function login(credentials: LoginRequest): Promise<AuthResponse> {
  const url = `${API_BASE_URL}/auth/login`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorMessage = await response.text();

      throw new Error(
        errorMessage || `Login failed with HTTP ${response.status}`,
      );
    }

    const data: AuthResponse = await response.json();

    // Verify that the backend returned a JWT
    if (!data.token) {
      throw new Error("Authentication response does not contain a token");
    }

    // Save JWT securely on the device
    await saveToken(data.token);
    await saveUser({
      userId: data.userId,
      name: data.name,
      email: data.email,
      role: data.role,
    });

    console.log("Login successful");
    console.log("JWT saved securely:", true);
    console.log("User:", data.name);
    console.log("Role:", data.role);

    return data;
  } catch (error) {
    console.log("Login error:", error);
    throw error;
  }
}
