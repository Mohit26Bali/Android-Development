import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Session, User } from "../models/account";
import { NETWORK_VERSION } from "./storage";

// The token is as good as a password, so it goes in the phone's encrypted storage. A browser has none.
const safeStorage = createJSONStorage<{ token: string | null; user: User | null }>(() =>
  Platform.OS === "web"
    ? AsyncStorage
    : { getItem: SecureStore.getItemAsync, setItem: SecureStore.setItemAsync, removeItem: SecureStore.deleteItemAsync },
);

interface SessionState {
  token: string | null;
  user: User | null;
  /** False until the saved sign-in has been read, so the welcome screen never flashes by. */
  ready: boolean;
  signIn: (session: Session) => void;
  setUser: (user: User) => void;
  signOut: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      ready: false,
      signIn: ({ token, user }) => set({ token, user }),
      setUser: (user) => set({ user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: "session",
      storage: safeStorage,
      version: NETWORK_VERSION,
      migrate: () => ({ token: null, user: null }), // an account of another database
      partialize: ({ token, user }) => ({ token, user }),
      onRehydrateStorage: () => () => useSession.setState({ ready: true }),
    },
  ),
);
