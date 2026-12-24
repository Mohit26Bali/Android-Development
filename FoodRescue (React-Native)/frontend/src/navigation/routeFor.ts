// Decides which part of the app to show. One small function with no React code, so it can be tested.
//
//   loading        -> still looking up a saved login (splash)
//   auth           -> nobody logged in: login and sign-up screens
//   DONOR / ORGANISATION / OPERATOR -> the tabs for that role
import { Role, Session } from "../models/auth";

export type Route = "loading" | "auth" | Role;

export function routeFor(initializing: boolean, session: Session | null): Route {
  if (initializing) return "loading"; // never show the login screen to someone who is logged in
  if (!session) return "auth";
  return session.role;
}
