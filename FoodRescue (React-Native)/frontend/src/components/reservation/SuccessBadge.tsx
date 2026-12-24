// The "reserved" moment: a badge springs in and a ring expands once around it.
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { theme } from "../../theme";
import { Icon } from "../common/Icon";

const SIZE = 112;

export function SuccessBadge() {
  const reduced = useReducedMotion();
  const pop = useRef(new Animated.Value(reduced ? 1 : 0.6)).current;
  const ring = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) return;
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.timing(ring, { toValue: 1, duration: 700, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View
        style={[styles.ring, { opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }]}
      />
      <Animated.View style={[styles.disc, { opacity: pop.interpolate({ inputRange: [0.6, 1], outputRange: [0, 1] }), transform: [{ scale: pop }] }]}>
        <Icon name="reserve" size={64} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE * 1.5, height: SIZE * 1.5, alignItems: "center", justifyContent: "center" },
  disc: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: theme.colors.primarySoft, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 3, borderColor: theme.colors.primary },
});
