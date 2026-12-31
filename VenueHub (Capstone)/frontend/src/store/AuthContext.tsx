/**
 * AuthContext.tsx: who is signed in, shared with the whole app.
 *
 * Layer:   store (app-wide state)
 * Uses:    services/sessionStorage (save and restore the login on the phone), services/api (hand over the
 *          token; get told when the backend says it has expired), models/auth
 * Used by: navigation/RootLayout (wraps the app in <AuthProvider>), navigation/AppStack (shows the signed-in
 *          or signed-out screens), hooks/useLogin (signs in), screens that need the name or want to sign out
 * Why:     many screens need to know "is someone signed in, and who?". Keeping it in one provider means the
 *          token lives in one place, a saved login is restored when the app starts, and an expired login
 *          signs the person out wherever they are.
 */
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { Session } from "../models/auth";
import { setAuthToken, setUnauthorizedHandler } from "../services/api";
import { hasSeenIntro, markIntroSeen } from "../services/introStorage";
import { loadServerAddress } from "../services/serverAddress";
import { biometricEnabled } from "../services/biometricService";
import { forgetThisDevice } from "../services/pushService";
import { clearSession, loadSession, saveSession } from "../services/sessionStorage";

interface AuthState {
  /** The signed-in person, or null when signed out. */
  session: Session | null;
  /** True until the saved login (if any) has been looked up. The app shows its splash screen meanwhile. */
  loading: boolean;
  /** Remembers a new sign-in: keeps the token for requests and saves it on the phone. */
  signIn: (session: Session) => Promise<void>;
  /** Changes part of the saved sign-in, for example onboardingDone once sign-up is finished. */
  updateSession: (patch: Partial<Session>) => Promise<void>;
  /** True once the welcome tour has been shown (or skipped) on this phone. */
  introSeen: boolean;
  finishIntro: () => void;
  /** True while a saved login waits for the fingerprint (only when the person turned that on). */
  locked: boolean;
  /** Called once the phone confirmed it is the owner. */
  unlock: () => void;
  /** Forgets the sign-in everywhere. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [introSeen, setIntroSeen] = useState(true); // true until the stored answer is known, so the tour never flashes
  const finishIntro = useCallback(() => {
    setIntroSeen(true);
    void markIntroSeen();
  }, []);
  const unlock = useCallback(() => setLocked(false), []);
  const sessionRef = useRef<Session | null>(null); // the latest session, readable inside callbacks
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const signOut = useCallback(async () => {
    await forgetThisDevice(); // while the login still works, so the server stops sending to this phone
    setAuthToken(null);
    setSession(null);
    setLocked(false);
    await clearSession(); // the saved fingerprint login stays on purpose: it is what the sign-in screen offers next
  }, []);

  const signIn = useCallback(async (next: Session) => {
    setAuthToken(next.token);
    await saveSession(next);
    setSession(next);
  }, []);

  const updateSession = useCallback(async (patch: Partial<Session>) => {
    const current = sessionRef.current;
    if (!current) return;
    const next = { ...current, ...patch };
    await saveSession(next);
    setSession(next);
  }, []);

  // When the app starts: restore a saved login, if it is still valid.
  useEffect(() => {
    let active = true;
    (async () => {
      await loadServerAddress(); // the backend address the person saved, before anything calls the server
      const saved = await loadSession();
      const protectedByPhone = saved ? await biometricEnabled() : false;
      const seen = await hasSeenIntro();
      if (!active) return;
      setIntroSeen(seen);
      if (saved) {
        setAuthToken(saved.token);
        setSession(saved);
        setLocked(protectedByPhone);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // The backend answered 401 to a request that carried our token: the login has expired, so sign out.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void signOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo(() => ({ session, loading, locked, unlock, introSeen, finishIntro, signIn, updateSession, signOut }), [session, loading, locked, unlock, introSeen, finishIntro, signIn, updateSession, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** The sign-in state. Only works inside <AuthProvider>. */
export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
