// The scroll position of a list or scroll view as an animated value, updated on the native side.
import { useMemo, useRef } from "react";
import { Animated } from "react-native";

export function useScrollY() {
  const scrollY = useRef(new Animated.Value(0)).current;
  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }), [scrollY]);
  return { scrollY, onScroll };
}
