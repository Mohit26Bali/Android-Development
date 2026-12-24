// A header that slides up as the list scrolls: the top part (the hero) leaves, the rest stays pinned.
// Everything is driven by the scroll position on the native side, so it stays smooth.
import { useMemo, useRef, useState } from "react";
import { Animated, LayoutChangeEvent } from "react-native";

export function useCollapsingHeader(estimatedHeight = 250) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const [heroHeight, setHeroHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(estimatedHeight);

  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }), [scrollY]);

  const range = Math.max(heroHeight, 1);
  const translateY = scrollY.interpolate({ inputRange: [0, range], outputRange: [0, -range], extrapolate: "clamp" });
  const heroOpacity = scrollY.interpolate({ inputRange: [0, range * 0.6], outputRange: [1, 0], extrapolate: "clamp" });

  return {
    onScroll,
    translateY,
    heroOpacity,
    headerHeight,
    onHeroLayout: (e: LayoutChangeEvent) => setHeroHeight(e.nativeEvent.layout.height),
    onHeaderLayout: (e: LayoutChangeEvent) => setHeaderHeight(e.nativeEvent.layout.height),
  };
}
