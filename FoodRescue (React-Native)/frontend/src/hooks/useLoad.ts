// Loads data for a screen and keeps it up to date.
//
//   const load = useCallback(() => getDonations(category), [category]);
//   const { data, loading, refreshing, error, refresh, retry } = useLoad(load);
//
// Wrap the loader in useCallback with the values it uses; a new loader restarts the screen.
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { LayoutAnimation, LayoutAnimationConfig } from "react-native";

import { LIST_CHANGE_ANIMATION, motion, shouldAnimateListChange } from "../utils/motion";
import { LoadController, LoadState } from "./loadController";
import { useReducedMotion } from "./useReducedMotion";

const LIST_ANIMATION: LayoutAnimationConfig = {
  duration: motion.base + 40,
  create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  update: { type: LayoutAnimation.Types.easeInEaseOut },
  delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
};

export function useLoad<T>(loader: () => Promise<T>): LoadState<T> & { refresh: () => void; retry: () => void } {
  const controller = useMemo(() => new LoadController<T>(), []);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const previous = useRef<unknown>(null);

  // Items that appear or disappear in a list we were already showing slide in or fade out
  const subscribe = useCallback(
    (listener: () => void) =>
      controller.subscribe(() => {
        const next = controller.getState().data;
        if (LIST_CHANGE_ANIMATION && !reducedRef.current && shouldAnimateListChange(previous.current, next)) {
          LayoutAnimation.configureNext(LIST_ANIMATION);
        }
        previous.current = next;
        listener();
      }),
    [controller]
  );
  const state = useSyncExternalStore(subscribe, controller.getState);

  useEffect(() => {
    controller.start(loader);
  }, [controller, loader]);

  useEffect(() => controller.dispose, [controller]);

  useFocusEffect(
    useCallback(() => {
      controller.onFocus();
    }, [controller])
  );

  return { ...state, refresh: controller.refresh, retry: controller.retry };
}
