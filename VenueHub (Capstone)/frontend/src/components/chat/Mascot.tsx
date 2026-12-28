/**
 * Mascot.tsx: the VenueHub assistant: a little doorway (navy half, teal half) with a face, drawn in SVG and moved with Animated.
 *
 * Layer:   component
 * Uses:    react-native-svg, react-native's Animated, components/motion/useReduceMotion, theme
 * Used by: FloatingAssistant (the button), ChatSheet (the header), ChatMessage (the avatar)
 * Why:     it is the brand's doorway logo given a face, so the assistant belongs to the app. States change the face and the movement:
 *            idle     floats gently and blinks now and then
 *            greeting bounces, eyes wide, the ticket on its side wiggles
 *            thinking looks up and to the side, three thought dots appear
 *            happy    eyes curve into smiles, sparkles
 *            sorry    eyebrows up, a small frown (for an error)
 *          Everything is still when the phone's "Remove animations" is on (the face alone shows the mood). `animated` false keeps
 *          a small avatar still.
 */
import { useEffect, useState } from "react";
import { Animated, Easing } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors } from "@/theme";

export type MascotState = "idle" | "greeting" | "thinking" | "happy" | "sorry";

interface Props {
  state?: MascotState;
  size?: number;
  animated?: boolean;
}

const NAVY = colors.secondary;
const TEAL = colors.highlight;
const AMBER = colors.accent;

function Sparkle({ x, y, r }: { x: number; y: number; r: number }) {
  return <Path d={`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28} Z`} fill={AMBER} />;
}

export function Mascot({ state = "idle", size = 64, animated = true }: Props) {
  const reduce = useReduceMotion();
  const still = reduce || !animated;
  const [bob] = useState(() => new Animated.Value(0));
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    bob.setValue(0);
    if (still) return;
    const period = state === "greeting" ? 420 : state === "thinking" ? 1500 : 1300;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [state, still, bob]);

  // blink every few seconds while idle
  useEffect(() => {
    if (still || state !== "idle") return;
    let off: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setBlink(true);
      off = setTimeout(() => setBlink(false), 140);
    }, 3600);
    return () => {
      clearInterval(timer);
      clearTimeout(off);
      setBlink(false);
    };
  }, [state, still]);

  const lift = state === "greeting" ? -7 : -3;
  const lookX = state === "thinking" ? 2.6 : 0;
  const lookY = state === "thinking" ? -2.6 : 0.6;
  const eyeR = state === "greeting" ? 8.4 : 7.2;

  const eyes = (state === "happy" || blink)
    ? [-1, 1].map((s) => <Path key={s} d={`M${60 + s * 14 - 6} 55 Q${60 + s * 14} ${state === "happy" ? 46 : 52} ${60 + s * 14 + 6} 55`} stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" fill="none" />)
    : [-1, 1].map((s) => (
        <G key={s}>
          <Circle cx={60 + s * 14} cy={52} r={eyeR} fill="#FFFFFF" />
          <Circle cx={60 + s * 14 + lookX} cy={52 + lookY} r={3.6} fill={NAVY} />
        </G>
      ));

  const mouth = state === "happy"
    ? <Path d="M51 66 Q60 79 69 66 Z" fill="#FFFFFF" />
    : state === "thinking"
      ? <Rect x={55} y={69} width={10} height={3} rx={1.5} fill="#FFFFFF" />
      : state === "sorry"
        ? <Path d="M52 73 Q60 65 68 73" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" />
        : <Path d="M52 67 Q60 75 68 67" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" />;

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, still ? 0 : lift * (size / 120)] }) }] }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Ellipse cx={60} cy={108} rx={26} ry={4.5} fill="#000000" opacity={0.12} />
        {/* the doorway: navy left half, teal right half, a thin seam */}
        <Path d="M30 104 V50 A30 30 0 0 1 60 20 V104 Z" fill={NAVY} />
        <Path d="M60 20 A30 30 0 0 1 90 50 V104 H60 Z" fill={TEAL} />
        <Rect x={59} y={22} width={2} height={82} fill="#F6F4EE" />
        {/* the little ticket on its side */}
        <G rotation={state === "greeting" ? 12 : 0} origin="90, 70">
          <Rect x={86} y={62} width={16} height={16} rx={3} fill={AMBER} />
          <Circle cx={102} cy={70} r={2.4} fill="#F6F4EE" />
        </G>
        {eyes}
        {mouth}
        {state === "thinking" ? <G><Circle cx={80} cy={16} r={2.4} fill={AMBER} /><Circle cx={88} cy={11} r={3.2} fill={AMBER} /><Circle cx={98} cy={6} r={4} fill={AMBER} /></G> : null}
        {state === "happy" ? <G><Sparkle x={24} y={34} r={7} /><Sparkle x={100} y={26} r={5} /></G> : null}
        {state === "sorry" ? <G><Path d="M45 40 L55 37" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" /><Path d="M75 40 L65 37" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" /></G> : null}
      </Svg>
    </Animated.View>
  );
}
