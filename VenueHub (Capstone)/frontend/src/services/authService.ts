/**
 * authService.ts: the sign-in calls to the backend.
 *
 * Layer:   service
 * Uses:    api.ts (to send the request), models/auth.ts (the shapes)
 * Used by: useLogin.ts (and later the sign-up hooks)
 * Why:     it knows which endpoint does what and nothing else: no screens, no storage, no state.
 *          Keeping calls in a service means a screen can be redrawn without touching the network code,
 *          and an endpoint can change without touching any screen.
 */
import { AuthResponse, LoginInput } from "../models/auth";
import { request } from "./api";

/** POST /api/v1/auth/login. A wrong email or password is a 401 ApiError with the field named in fieldErrors. */
export function login(input: LoginInput): Promise<AuthResponse> {
  return request<AuthResponse>("POST", "/auth/login", { email: input.email.trim(), password: input.password });
}
