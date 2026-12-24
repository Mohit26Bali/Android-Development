// Login and sign-up calls. Both return a Session: the token plus who the user is.
import { LoginInput, RegisterInput, Session } from "../models/auth";
import { request } from "./api";

// Spaces around the email are a common typing slip, so they are removed before sending.
export const login = (input: LoginInput) =>
  request<Session>("POST", "/api/auth/login", { ...input, email: input.email.trim() });

export const register = (input: RegisterInput) =>
  request<Session>("POST", "/api/auth/register", {
    ...input,
    name: input.name.trim(),
    email: input.email.trim(),
    address: input.address.trim(),
  });
