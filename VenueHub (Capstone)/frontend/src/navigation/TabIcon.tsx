/**
 * TabIcon.tsx: the icon of one tab, with the active marker above it.
 *
 * Layer:   navigation
 * Uses:    components/common/Icon, theme
 * Used by: MemberTabs, AdminTabs
 * Why:     both tab bars look the same (the design system's: icon above a word, a 3px petrol bar over the active
 *          one), so the icon is written once.
 */
import { useEffect, useRef } from "react";
import { Animated, ColorValue, StyleSheet, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { IconName } from "@/components/common/iconData";
import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors } from "@/theme";

export function TabIcon({ name, color, focused }: { name: IconName; color: ColorValue; focused: boolean }) {
  const reduce = useReduceMotion();
  const bounce = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!focused || reduce) return;
    bounce.setValue(0.7);
    Animated.spring(bounce, { toValue: 1, useNativeDriver: true, friction: 4, tension: 160 }).start(); // a small hop when you arrive on a tab
  }, [focused, reduce, bounce]);
  return (
    <View style={styles.iconBox}>
      {focused ? <View style={styles.marker} /> : null}
      <Animated.View style={{ transform: [{ scale: bounce }] }}>
        <Icon name={name} size={24} color={color} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBox: { alignItems: "center" },
  // A 3px bar above the active icon, as the design system asks.
  marker: { position: "absolute", top: -9, width: 32, height: 3, borderRadius: 2, backgroundColor: colors.primary },
});
