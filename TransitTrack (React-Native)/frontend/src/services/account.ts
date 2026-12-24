import type { Session, User } from "../models/account";
import type { Report } from "../models/report";
import type { Commute } from "../state/commuteStore";
import { request } from "./api";

export const signIn = (email: string, password: string) => request<Session>("POST", "/auth/login", { email, password });
export const signUp = (name: string, email: string, password: string) =>
  request<Session>("POST", "/auth/register", { name, email, password });
export const getMe = () => request<User>("GET", "/me", undefined, { auth: "required" });
export const saveMyCommute = (commute: Commute) => request<User>("PUT", "/me/commute", commute, { auth: "required" });
export const getMyReports = () => request<Report[]>("GET", "/me/reports", undefined, { auth: "required" });
