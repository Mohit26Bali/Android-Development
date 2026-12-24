import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { NewReport } from "../models/report";
import { NETWORK_VERSION, phoneStorage } from "./storage";

/** A report written without a connection. The names are kept so it can be shown while offline. */
export interface QueuedReport {
  report: NewReport;
  routeNumber: string;
  routeColor: string;
  stopName: string;
  writtenAt: string;
  /** Set when the server refused it: it will not be sent again, the rider has to decide. */
  problem: string | null;
}

interface OutboxState {
  queue: QueuedReport[];
  add: (item: QueuedReport) => void;
  remove: (clientKey: string) => void;
  markProblem: (clientKey: string, problem: string) => void;
}

export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      queue: [],
      add: (item) => set((s) => ({ queue: [item, ...s.queue] })),
      remove: (key) => set((s) => ({ queue: s.queue.filter((q) => q.report.clientKey !== key) })),
      markProblem: (key, problem) =>
        set((s) => ({ queue: s.queue.map((q) => (q.report.clientKey === key ? { ...q, problem } : q)) })),
    }),
    {
      name: "outbox",
      storage: phoneStorage,
      version: NETWORK_VERSION,
      // Never send it to a stop that now is another place, but do not lose it silently either
      migrate: (old) => ({
        queue: ((old as Partial<OutboxState> | null)?.queue ?? []).map((q) => ({ ...q, problem: "This stop is no longer part of the network." })),
      }),
      partialize: ({ queue }) => ({ queue }),
    },
  ),
);
