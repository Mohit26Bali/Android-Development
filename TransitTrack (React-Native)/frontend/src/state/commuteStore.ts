import { create } from "zustand";
import { persist } from "zustand/middleware";

import { NETWORK_VERSION, phoneStorage } from "./storage";

export interface Commute {
  routeId: number;
  stopId: number;
}

interface CommuteState {
  commute: Commute | null;
  /** False until the saved value has been read, so the app does not flash the "choose a stop" screen. */
  ready: boolean;
  save: (commute: Commute) => void;
}

export const useCommute = create<CommuteState>()(
  persist((set) => ({ commute: null, ready: false, save: (commute) => set({ commute }) }), {
    name: "commute",
    storage: phoneStorage,
    version: NETWORK_VERSION,
    migrate: () => ({ commute: null }), // a stop of another network
    partialize: ({ commute }) => ({ commute }),
    onRehydrateStorage: () => () => useCommute.setState({ ready: true }),
  }),
);
