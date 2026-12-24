import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { WeighIn } from "../models/pickup";
import { phoneStorage } from "./storage";

/** A weigh-in done without a connection. */
export interface WaitingWeighIn {
  pickupId: number;
  /** Only this collector's phone session may send it. */
  userId: number;
  name: string;
  totalKg: number;
  weighIn: WeighIn;
  /** Set when the server refused it: it will not be sent again, the collector has to decide. */
  problem: string | null;
}

interface WeighState {
  queue: WaitingWeighIn[];
  add: (item: WaitingWeighIn) => void;
  remove: (pickupId: number) => void;
  markProblem: (pickupId: number, problem: string) => void;
}

export const useWeighQueue = create<WeighState>()(
  persist(
    (set) => ({
      queue: [],
      add: (item) => set((s) => ({ queue: [...s.queue.filter((q) => q.pickupId !== item.pickupId), item] })),
      remove: (id) => set((s) => ({ queue: s.queue.filter((q) => q.pickupId !== id) })),
      markProblem: (id, problem) => set((s) => ({ queue: s.queue.map((q) => (q.pickupId === id ? { ...q, problem } : q)) })),
    }),
    { name: "greencollect-weigh", storage: phoneStorage, partialize: ({ queue }) => ({ queue }) },
  ),
);
