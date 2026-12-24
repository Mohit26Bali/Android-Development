import { create } from "zustand";
import { persist } from "zustand/middleware";

import { phoneStorage } from "./storage";

interface GuestState {
  /** References of what was posted and claimed on this phone without an account. Newest first. */
  items: string[];
  claims: string[];
  remember: (kind: "items" | "claims", reference: string) => void;
}

export const useGuest = create<GuestState>()(
  persist(
    (set) => ({
      items: [],
      claims: [],
      remember: (kind, reference) => set((s) => ({ [kind]: [reference, ...s[kind].filter((r) => r !== reference)].slice(0, 20) })),
    }),
    { name: "campusconnect-guest", storage: phoneStorage },
  ),
);
