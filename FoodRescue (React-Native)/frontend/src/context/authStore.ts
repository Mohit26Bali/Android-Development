// Who is logged in right now? This small store is the single answer.
//
// It has no React code in it on purpose, so it can be tested on its own.
// AuthContext.tsx connects it to the screens.
//
// What it does:
//   init()     at app start: restores a saved login (if still valid) and starts watching for expiry
//   signIn()   log in, remember the login on the phone, give the token to the request code
//   signUp()   same, for a new account
//   signOut()  forget everything
//   when the backend says "401" (login expired) the user is logged out and a notice is set
import { LoginInput, RegisterInput, Session } from "../models/auth";
import { setAuthToken, setUnauthorizedHandler } from "../services/api";
import { login, register } from "../services/authService";
import { clearSession, loadSession, saveSession } from "../services/sessionStorage";

export interface AuthState {
  session: Session | null; // null = nobody logged in
  initializing: boolean; // true until the saved login has been looked up (show a splash/loading meanwhile)
  notice: string | null; // a message for the login screen, e.g. "Your login has expired"
}

type Listener = () => void;

export const EXPIRED_NOTICE = "Your login has expired. Please log in again.";

export class AuthStore {
  private state: AuthState = { session: null, initializing: true, notice: null };
  private listeners = new Set<Listener>();

  // --- reading (used by React's useSyncExternalStore) ---------------------------------
  // Arrow functions so they can be passed around without losing `this`.
  getState = (): AuthState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener); // call the result to stop listening
  };

  // --- actions ------------------------------------------------------------------------
  async init(): Promise<void> {
    setUnauthorizedHandler(() => this.expire());
    const saved = await loadSession(); // null when nothing saved, damaged or expired
    if (saved) setAuthToken(saved.token);
    this.setState({ session: saved, initializing: false });
  }

  // Both throw an ApiError when the backend refuses (wrong password, email taken...).
  // The screen catches it and shows the message.
  async signIn(input: LoginInput): Promise<void> {
    await this.start(await login(input));
  }

  async signUp(input: RegisterInput): Promise<void> {
    await this.start(await register(input));
  }

  async signOut(): Promise<void> {
    setAuthToken(null);
    await this.forget();
    this.setState({ session: null, notice: null });
  }

  // --- inside ---------------------------------------------------------------------
  private async start(session: Session): Promise<void> {
    setAuthToken(session.token);
    try {
      await saveSession(session);
    } catch {
      // Saving failed: the user stays logged in for this visit, they will just have to log in next time.
    }
    this.setState({ session, notice: null, initializing: false });
  }

  // Called by the request code when the backend answers 401 while we hold a token.
  private expire(): void {
    if (!this.state.session) return; // already logged out, ignore the extra calls
    setAuthToken(null);
    void this.forget();
    this.setState({ session: null, notice: EXPIRED_NOTICE });
  }

  private async forget(): Promise<void> {
    try {
      await clearSession();
    } catch {
      // Nothing useful to do if the phone's storage fails.
    }
  }

  // A NEW object each time, so React notices the change.
  private setState(change: Partial<AuthState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }
}

// The one store the whole app uses.
export const authStore = new AuthStore();
