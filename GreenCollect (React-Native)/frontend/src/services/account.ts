import type { Session } from "../models/account";
import { request } from "./api";

export interface NewAccount {
  name: string;
  email: string;
  password: string;
  societyId: number;
  home: string;
  contact: string;
}

export const signIn = (email: string, password: string) => request<Session>("POST", "/auth/login", { email, password });
export const signUp = (account: NewAccount) => request<Session>("POST", "/auth/register", account);
