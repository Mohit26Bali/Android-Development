import { create } from "zustand";

import type { Ride } from "../models/ride";

interface RideState {
  ride: Ride | null;
  /** The last ride after it ended, for the thank-you page. */
  finished: Ride | null;
  /** The last position could not be sent. Sharing goes on and tries again. */
  offline: boolean;
}

/** The ride being shared now. Not saved: after the app was closed, nobody is sharing any more. */
export const useRide = create<RideState>()(() => ({ ride: null, finished: null, offline: false }));
