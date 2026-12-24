// Whether the phone's "reduce motion" setting is on. Shared, so every animation can check it.
import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";

let reduced = false;
let started = false;
const listeners = new Set<() => void>();

function start() {
  if (started) return;
  started = true;
  const set = (value: boolean) => {
    if (value === reduced) return;
    reduced = value;
    listeners.forEach((notify) => notify());
  };
  AccessibilityInfo.isReduceMotionEnabled().then(set).catch(() => undefined);
  AccessibilityInfo.addEventListener("reduceMotionChanged", set);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useReducedMotion = (): boolean => useSyncExternalStore(subscribe, () => reduced);
