import { create } from "zustand";
import { persist } from "zustand/middleware";

import { phoneStorage } from "./storage";

interface Settings {
  /** Empty = use the PC that Expo runs on. */
  serverUrl: string;
  set: (change: Partial<Pick<Settings, "serverUrl">>) => void;
}

export const useSettings = create<Settings>()(
  persist((set) => ({ serverUrl: "", set }), {
    name: "campusconnect-settings",
    storage: phoneStorage,
  }),
);
