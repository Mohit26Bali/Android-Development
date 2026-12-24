import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Session, User } from "../models/account";

// The token is as good as a password, so it goes in the phone's encrypted storage. A browser has none.
const safeStorage = createJSONStorage<{ token: string | null; user: User | null }>(() =>
  Platform.OS === "web"
    ? AsyncStorage
    : { getItem: SecureStore.getItemAsync, setItem: SecureStore.setItemAsync, removeItem: SecureStore.deleteItemAsync },
);

interface SessionState {
  token: string | null;
  user: User | null;
  /** False until the saved sign-in has been read, so a collector never sees the resident's tabs flash by. */
  ready: boolean;
  signIn: (session: Session) => void;
  signOut: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      ready: false,
      signIn: ({ token, user }) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: "greencollect-session",
      storage: safeStorage,
      partialize: ({ token, user }) => ({ token, user }),
      onRehydrateStorage: () => () => useSession.setState({ ready: true }),
    },
  ),
);

export const useRole = () => useSession((s) => s.user?.role ?? "GUEST");
