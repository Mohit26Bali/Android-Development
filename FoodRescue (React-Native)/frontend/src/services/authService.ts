import { LoginInput, RegisterInput, Session } from "../models/auth";
import { request } from "./api";

export const login = (input: LoginInput) => request<Session>("POST", "/api/auth/login", input);

export const register = (input: RegisterInput) => request<Session>("POST", "/api/auth/register", input);
