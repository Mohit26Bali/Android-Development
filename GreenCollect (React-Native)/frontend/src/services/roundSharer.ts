// The collector's round: gets positions and sends the newest one, until the round ends.
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import type { Place } from "../models/live";
import { useRound } from "../state/roundStore";
import { useSession } from "../state/sessionStore";
import { newKey } from "../utils/newKey";
import { ApiError } from "./ApiError";
import { endRound, sendPosition } from "./live";
import { askForLocation, watchPosition } from "./positions";
import { queryClient } from "./queryClient";

const EVERY_MS = 4000;
const TAG = "round";

let stopWatching: (() => void) | null = null;
let lastSent = 0;
let sending = false;

export async function startRound() {
  if (useRound.getState().key) return;
  await askForLocation();
  const key = newKey();
  useRound.setState({ key, me: null, offline: false });
  try {
    const stop = await watchPosition((me) => {
      if (useRound.getState().key !== key) return;
      useRound.setState({ me });
      void send(key, me);
    });
    if (useRound.getState().key === key) stopWatching = stop;
    else stop(); // ended while the GPS was starting
    void activateKeepAwakeAsync(TAG).catch(() => {}); // with the screen off, positions would stop
  } catch (error) {
    stopHere();
    throw error;
  }
}

/** Stops on this phone at once. If the server cannot be reached, it forgets the round by itself after ten minutes. */
export function stopRound() {
  const { key } = useRound.getState();
  if (!key) return;
  stopHere();
  void endRound(key).catch(() => {});
}

async function send(key: string, me: Place) {
  if (sending || Date.now() - lastSent < EVERY_MS) return;
  const first = lastSent === 0;
  sending = true;
  lastSent = Date.now();
  try {
    await sendPosition(key, me);
    if (first) void queryClient.invalidateQueries({ queryKey: ["stops"] }); // now sorted from here
    if (useRound.getState().key === key) useRound.setState({ offline: false });
  } catch (error) {
    if (useRound.getState().key !== key) return;
    if (error instanceof ApiError && (error.status === 401 || error.status === 409)) stopHere();
    else useRound.setState({ offline: true });
  } finally {
    sending = false;
  }
}

function stopHere() {
  stopWatching?.();
  stopWatching = null;
  lastSent = 0;
  useRound.setState({ key: null, me: null, offline: false });
  void deactivateKeepAwake(TAG).catch(() => {});
}

// The sign-in ended by itself
useSession.subscribe((now, before) => {
  if (before.token && !now.token) stopHere();
});
