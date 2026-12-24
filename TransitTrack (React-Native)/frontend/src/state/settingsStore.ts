import { create } from "zustand";
import { persist } from "zustand/middleware";

import { phoneStorage } from "./storage";

interface Settings {
  /** Empty = use the PC that Expo runs on. */
  serverUrl: string;
  demoTools: boolean;
  set: (change: Partial<Pick<Settings, "serverUrl" | "demoTools">>) => void;
}

export const useSettings = create<Settings>()(
  persist((set) => ({ serverUrl: "", demoTools: false, set }), {
    name: "settings",
    storage: phoneStorage,
  }),
);
