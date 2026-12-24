import { create } from "zustand";
import { persist } from "zustand/middleware";

import { newKey } from "../utils/newKey";
import { phoneStorage } from "./storage";

interface Device {
  /** Random, made on this phone. It stops double votes and says nothing about the person. */
  key: string;
  /** How this phone voted, by report id. */
  votes: Record<number, boolean>;
  setVote: (reportId: number, stillTrue: boolean) => void;
}

export const useDevice = create<Device>()(
  persist(
    (set) => ({ key: "", votes: {}, setVote: (id, value) => set((s) => ({ votes: { ...s.votes, [id]: value } })) }),
    { name: "device", storage: phoneStorage, partialize: ({ key, votes }) => ({ key, votes }) },
  ),
);

export function deviceKey(): string {
  if (!useDevice.getState().key) useDevice.setState({ key: newKey() });
  return useDevice.getState().key;
}
