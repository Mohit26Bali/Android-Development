/**
 * authService.ts: the sign-in and sign-up calls to the backend.
 *
 * Layer:   service
 * Uses:    api.ts (to send the request), models/auth.ts (the shapes)
 * Used by: useLogin (sign in), useSignUp (sign-up step 1)
 * Why:     it knows which endpoint does what and nothing else: no screens, no storage, no state.
 *          Keeping calls in a service means a screen can be redrawn without touching the network code,
 *          and an endpoint can change without touching any screen.
 */
import { AuthResponse, LoginInput, RegisterInput } from "../models/auth";
import { request } from "./api";

/** POST /auth/login. A wrong email or password is a 401 ApiError with the field named in fieldErrors. */
export function login(input: LoginInput): Promise<AuthResponse> {
  return request<AuthResponse>("POST", "/auth/login", { email: input.email.trim(), password: input.password });
}

/** POST /auth/register: sign-up step 1. Always makes a Member. The answer carries a token, so the person is signed in at once. */
export function register(input: RegisterInput): Promise<AuthResponse> {
  return request<AuthResponse>("POST", "/auth/register", { name: input.name.trim(), email: input.email.trim(), password: input.password });
}
