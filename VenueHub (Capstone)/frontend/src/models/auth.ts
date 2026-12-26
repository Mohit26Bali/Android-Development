/**
 * auth.ts: the shapes of the sign-in data (types only, no code).
 *
 * Layer:   model (the bottom layer: imports nothing from the app)
 * Used by: authService.ts (the answer to /auth/login), sessionStorage.ts (what is saved on the phone),
 *          AuthContext.tsx (the signed-in state), useLogin.ts and the screens
 * Why:     the backend and the app must agree on these shapes. They match the backend's
 *          AuthResponse and LoginRequest records (backend/.../dto).
 */

/** The two roles the backend knows. A member books; an admin looks after the venue. */
export type Role = "MEMBER" | "ADMIN";

/** What the backend sends back after a successful login or sign-up (backend: AuthResponse). */
export interface AuthResponse {
  token: string;
  userId: number;
  name: string;
  role: Role;
  /** False while the person has not finished the sign-up steps, so the app can carry on with them. */
  onboardingDone: boolean;
}

/** Sign-up step 1: what the person types (backend: RegisterRequest). */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** What the person types on the sign-in screen (backend: LoginRequest). */
export interface LoginInput {
  email: string;
  password: string;
}

/** What the app keeps while signed in, and saves on the phone so the login survives a restart. */
export type Session = AuthResponse;
