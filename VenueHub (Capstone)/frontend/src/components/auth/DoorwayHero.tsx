/**
 * DoorwayHero.tsx: the doorway from the logo, big, reacting to what the person does on the sign-in screen.
 *
 * Layer:   component
 * Uses:    react-native-svg, react-native's Animated, useReduceMotion, theme
 * Used by: LoginScreen
 * Why:     sign-in is literally entering a door. The doorway is two halves (navy and teal) with a face:
 *            idle      doors shut, eyes forward, an occasional blink
 *            email     the door is a little ajar and warm light shows; the eyes look down at the box and drift with the typing
 *            password  the doors close and the eyes shut: it is not looking at your password
 *            thinking  (signing in) eyes up, thought dots
 *            sorry     (a wrong password) a little shake and a frown
 *            welcome   (success) the doors swing wide open and fade
 *          All movement stops when the phone's "Remove animations" is on; the face alone shows the mood.
 */
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors } from "@/theme";

export type DoorMood = "idle" | "email" | "password" | "thinking" | "sorry" | "welcome";

interface Props {
  mood: DoorMood;
  /** -1 (look left) to 1 (look right): how far through the email the person has typed. */
  look: number;
  size: number;
  /** True on a dark sky: the navy half is lightened and a soft halo is drawn so the doorway does not disappear into the night. */
  dark?: boolean;
}

const LEFT = "M44 176 V80 A56 56 0 0 1 100 24 V176 Z";
const RIGHT = "M100 24 A56 56 0 0 1 156 80 V176 H100 Z";

export function DoorwayHero({ mood, look, size, dark = false }: Props) {
  const reduce = useReduceMotion();
  const [gap] = useState(() => new Animated.Value(0)); // 0 shut ... 1 ajar ... 4 wide open
  const [shake] = useState(() => new Animated.Value(0));
  const [bob] = useState(() => new Animated.Value(0));
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const target = mood === "email" ? 1 : mood === "welcome" ? 4 : 0;
    Animated.timing(gap, { toValue: target, duration: reduce ? 0 : mood === "welcome" ? 650 : 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [mood, reduce, gap]);

  useEffect(() => {
    if (mood !== "sorry" || reduce) return;
    Animated.sequence([-1, 1, -0.7, 0.7, -0.3, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 70, useNativeDriver: true }))).start();
  }, [mood, reduce, shake]);

  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduce, bob]);

  useEffect(() => {
    if (reduce || mood !== "idle") return;
    let off: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setBlink(true);
      off = setTimeout(() => setBlink(false), 150);
    }, 3400);
    return () => {
      clearInterval(timer);
      clearTimeout(off);
      setBlink(false);
    };
  }, [mood, reduce]);

  const shut = mood === "password" || blink;
  const lx = mood === "email" ? look * 4 : mood === "thinking" ? 3 : 0;
  const ly = mood === "email" ? 3 : mood === "thinking" ? -3 : 1;
  const px = size / 200; // one design unit in points
  const open = (sign: number) => gap.interpolate({ inputRange: [0, 1, 4], outputRange: [0, sign * 4 * px, sign * 62 * px] });

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, opacity: gap.interpolate({ inputRange: [0, 3, 4], outputRange: [1, 1, 0.15] }), transform: [{ translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-8, 8] }) }, { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, reduce ? 0 : -4] }) }, { scale: gap.interpolate({ inputRange: [0, 4], outputRange: [1, 1.12] }) }] }}
    >
      {/* the light behind the doors, seen when they open */}
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 200 200">
        {dark ? <Circle cx={100} cy={104} r={96} fill="#FFFFFF" opacity={0.09} /> : null}
        {dark ? <Path d={`${LEFT} ${RIGHT}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} /> : null}
        <Path d={`${LEFT} ${RIGHT}`} fill="#FFE3A6" />
        <Rect x={96} y={24} width={8} height={152} fill="#FFF4D6" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: open(-1) }] }]}>
        <Svg width={size} height={size} viewBox="0 0 200 200"><Path d={LEFT} fill={dark ? "#244B66" : colors.secondary} /></Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: open(1) }] }]}>
        <Svg width={size} height={size} viewBox="0 0 200 200"><Path d={RIGHT} fill={colors.highlight} /></Svg>
      </Animated.View>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Rect x={99} y={26} width={2} height={150} fill={mood === "email" ? "none" : "#F6F4EE"} />
          <G>
            <Rect x={150} y={118} width={28} height={28} rx={5} fill={colors.accent} />
            <Circle cx={178} cy={132} r={4} fill="#F6F4EE" />
          </G>
          {shut
            ? [-1, 1].map((s) => <Path key={s} d={`M${100 + s * 26 - 10} 98 Q${100 + s * 26} ${mood === "password" ? 106 : 92} ${100 + s * 26 + 10} 98`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />)
            : [-1, 1].map((s) => (
                <G key={s}>
                  <Circle cx={100 + s * 26} cy={96} r={13} fill="#FFFFFF" />
                  <Circle cx={100 + s * 26 + lx} cy={96 + ly} r={6} fill={colors.secondary} />
                </G>
              ))}
          {mood === "sorry"
            ? <Path d="M84 134 Q100 120 116 134" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />
            : mood === "welcome"
              ? <Path d="M82 124 Q100 148 118 124 Z" fill="#FFFFFF" />
              : <Path d="M84 124 Q100 140 116 124" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" />}
          {mood === "thinking" ? <G><Circle cx={132} cy={30} r={4} fill={colors.accent} /><Circle cx={146} cy={20} r={5} fill={colors.accent} /><Circle cx={162} cy={10} r={6.5} fill={colors.accent} /></G> : null}
        </Svg>
      </View>
    </Animated.View>
  );
}
