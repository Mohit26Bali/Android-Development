// "I'm on board": gets positions, sends them, and stops by itself when the server says the ride is over.
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import type { Fix, Ride } from "../models/ride";
import { useRide } from "../state/rideStore";
import { useSession } from "../state/sessionStore";
import { ApiError } from "./ApiError";
import type { PositionSource } from "./positions";
import { sendPosition, startRide, stopRide } from "./rides";

const KEEP_AWAKE = "ride";

let stopSource: (() => void) | null = null;
let waiting: Fix | null = null;
let sending = false;

export async function startSharing(routeId: number, untilStopId: number, simulated: boolean, positions: PositionSource) {
  endLocally(null);
  const ride = await startRide(routeId, untilStopId, simulated);
  useRide.setState({ ride, finished: null, offline: false });
  try {
    const stop = await positions((fix) => {
      waiting = fix; // only the newest position matters
      void flush();
    });
    if (useRide.getState().ride?.id !== ride.id) stop(); // ended while the GPS was starting
    else stopSource = stop;
    // Without a background service, positions stop when the screen goes off
    void activateKeepAwakeAsync(KEEP_AWAKE).catch(() => {});
  } catch (error) {
    void stopRide(ride.id).catch(() => {});
    endLocally(null);
    throw error;
  }
}

/** Stops on this phone at once, whether or not the server can be reached. */
export function stopSharing() {
  const ride = useRide.getState().ride;
  if (!ride) return;
  endLocally({ ...ride, ended: true, endReason: "STOPPED" });
  void stopRide(ride.id).catch(() => {}); // if this fails, the bus simply fades out on the server
}

async function flush() {
  if (sending) return;
  sending = true;
  try {
    while (waiting) {
      const fix = waiting;
      waiting = null;
      const id = useRide.getState().ride?.id;
      if (id === undefined) return;
      try {
        const ride = await sendPosition(id, fix);
        if (useRide.getState().ride?.id !== id) return; // stopped in the meantime
        if (ride.ended) endLocally(ride);
        else useRide.setState({ ride, offline: false });
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 404)) endLocally(null);
        else useRide.setState({ offline: true });
        return; // the next position tries again
      }
    }
  } finally {
    sending = false;
  }
}

function endLocally(finished: Ride | null) {
  stopSource?.();
  stopSource = null;
  waiting = null;
  useRide.setState({ ride: null, finished, offline: false });
  void deactivateKeepAwake(KEEP_AWAKE).catch(() => {});
}

// Signing out also stops sharing
useSession.subscribe((now, before) => {
  if (before.token && !now.token && useRide.getState().ride) endLocally(null);
});
