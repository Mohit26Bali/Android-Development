import { create } from "zustand";
import { persist } from "zustand/middleware";

import { phoneStorage } from "./storage";

interface GuestState {
  /** References of pickups booked on this phone without an account. Newest first. */
  references: string[];
  remember: (reference: string) => void;
}

export const useGuest = create<GuestState>()(
  persist(
    (set) => ({
      references: [],
      remember: (reference) => set((s) => ({ references: [reference, ...s.references.filter((r) => r !== reference)].slice(0, 20) })),
    }),
    { name: "greencollect-guest", storage: phoneStorage },
  ),
);
