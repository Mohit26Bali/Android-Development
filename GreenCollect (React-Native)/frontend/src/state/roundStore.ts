import { create } from "zustand";

import type { Place } from "../models/live";

interface RoundState {
  /** Random text for this round. Null = nobody can see the collector. */
  key: string | null;
  me: Place | null;
  /** The last position could not be sent. The next one tries again. */
  offline: boolean;
}

/** The round being shared now. Not saved: after the app was closed, nothing is shared any more. */
export const useRound = create<RoundState>()(() => ({ key: null, me: null, offline: false }));
