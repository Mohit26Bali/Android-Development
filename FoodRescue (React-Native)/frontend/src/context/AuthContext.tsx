// Makes the login state available to every screen.
//
//   // once, at the top of the app:
//   <AuthProvider> ...the app... </AuthProvider>
//
//   // in any screen:
//   const { session, signIn, signOut } = useAuth();
import { createContext, ReactNode, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

import { LoginInput, RegisterInput, Session } from "../models/auth";
import { authStore } from "./authStore";

interface AuthContextValue {
  session: Session | null;
  initializing: boolean;
  notice: string | null;
  signIn: (input: LoginInput) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Look up the saved login once, when the app starts.
  useEffect(() => {
    void authStore.init();
  }, []);

  // Re-renders the screens whenever the store changes.
  const state = useSyncExternalStore(authStore.subscribe, authStore.getState);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signIn: (input) => authStore.signIn(input),
      signUp: (input) => authStore.signUp(input),
      signOut: () => authStore.signOut(),
    }),
    [state]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
