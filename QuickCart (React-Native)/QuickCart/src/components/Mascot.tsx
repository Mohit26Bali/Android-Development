import { useEffect, useState } from "react";
import { Animated, Easing, View, type ViewStyle } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

// The QuickCart robot. It is drawn with SVG and animated with React Native's
// own Animated, so it needs no extra packages.
//   idle     - floats gently
//   greeting - waves and bounces
//   thinking - looks up, thought dots appear
//   success  - jumps, smiles, sparkles
export type MascotState = "idle" | "greeting" | "thinking" | "success";

const TEAL = "#00796b";
const LIGHT = "#4db6ac";
const SOFT = "#e0f2f1";
const INK = "#1f2933";

// Everything is drawn on a 120 x 120 grid and scaled to `size`
const GRID = 120;

function loop(
  value: Animated.Value,
  values: number[],
  duration: number,
  easing = Easing.inOut(Easing.sin),
) {
  return Animated.loop(
    Animated.sequence(
      values.map((toValue) =>
        Animated.timing(value, {
          toValue,
          duration,
          easing,
          useNativeDriver: true,
        }),
      ),
    ),
  );
}

type Props = {
  state?: MascotState;
  size?: number;
  style?: ViewStyle;
  // false = keep still (only the face changes). Used for small avatars.
  animated?: boolean;
};

export default function Mascot({
  state = "idle",
  size = 120,
  style,
  animated = true,
}: Props) {
  const k = size / GRID;

  const [bob] = useState(() => new Animated.Value(0)); // body up / down
  const [wave] = useState(() => new Animated.Value(0)); // arm angle, degrees
  const [dots] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);
  const [sparks] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);

  useEffect(() => {
    const running: Animated.CompositeAnimation[] = [];
    bob.setValue(0);
    wave.setValue(0);
    dots.forEach((d) => d.setValue(0));
    sparks.forEach((s) => s.setValue(0));

    // Still robot: nothing moves, the face alone shows the mood
    if (!animated) return;

    if (state === "idle") {
      running.push(loop(bob, [1, 0], 1400));
    } else if (state === "greeting") {
      // A calm wave: the body rocks slowly and the arm swings a little
      running.push(loop(bob, [1, 0], 1100));
      wave.setValue(-152);
      running.push(loop(wave, [-166, -138], 700));
    } else if (state === "thinking") {
      running.push(loop(bob, [1, 0], 1800));
      dots.forEach((d, i) =>
        running.push(
          Animated.loop(
            Animated.sequence([
              Animated.delay(i * 220),
              Animated.timing(d, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }),
              Animated.delay(500),
              Animated.timing(d, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
              }),
              Animated.delay((2 - i) * 220),
            ]),
          ),
        ),
      );
    } else {
      // success: a quick jump, arm up, sparkles twinkling
      wave.setValue(-155);
      running.push(loop(bob, [2, 0], 260, Easing.out(Easing.quad)));
      sparks.forEach((s, i) =>
        running.push(
          Animated.loop(
            Animated.sequence([
              Animated.delay(i * 250),
              Animated.timing(s, {
                toValue: 1,
                duration: 350,
                useNativeDriver: true,
              }),
              Animated.timing(s, {
                toValue: 0,
                duration: 350,
                useNativeDriver: true,
              }),
              Animated.delay((2 - i) * 250),
            ]),
          ),
        ),
      );
    }

    running.forEach((a) => a.start());
    return () => running.forEach((a) => a.stop());
  }, [state, animated, bob, wave, dots, sparks]);

  // How far the body moves, in grid units
  const lift = state === "success" ? 7 : 3;
  const translateY = bob.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, -lift * k, -lift * 2 * k],
  });
  const armAngle = wave.interpolate({
    inputRange: [-360, 360],
    outputRange: ["-360deg", "360deg"],
  });

  const abs = (x: number, y: number, w: number, h: number): ViewStyle => ({
    position: "absolute",
    left: x * k,
    top: y * k,
    width: w * k,
    height: h * k,
  });

  const happy = state === "success";
  const thinking = state === "thinking";
  const smile = happy || state === "greeting";

  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`QuickCart assistant, ${state === "thinking" ? "thinking" : state === "success" ? "happy" : "ready"}`}
    >
      {/* Shadow on the ground */}
      <Svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        style={{ position: "absolute" }}
      >
        <Ellipse cx="60" cy="113" rx="24" ry="4" fill="rgba(0,0,0,0.15)" />
      </Svg>

      {/* The robot, which floats as one piece */}
      <Animated.View
        style={{ width: size, height: size, transform: [{ translateY }] }}
      >
        <Svg width={size} height={size} viewBox="0 0 120 120">
          {/* antenna */}
          <Rect x="58.5" y="14" width="3" height="12" rx="1.5" fill={TEAL} />
          <Circle cx="60" cy="11" r="4.5" fill={LIGHT} />
          {/* ears */}
          <Rect x="17" y="40" width="7" height="15" rx="3.5" fill={LIGHT} />
          <Rect x="96" y="40" width="7" height="15" rx="3.5" fill={LIGHT} />
          {/* head and face plate */}
          <Rect x="24" y="26" width="72" height="46" rx="16" fill={TEAL} />
          <Rect x="31" y="33" width="58" height="32" rx="11" fill={SOFT} />
          {/* eyes */}
          {happy ? (
            <>
              <Path
                d="M42 49 Q48 41 54 49"
                stroke={INK}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M66 49 Q72 41 78 49"
                stroke={INK}
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <Circle cx="40" cy="57" r="3.2" fill={LIGHT} opacity={0.55} />
              <Circle cx="80" cy="57" r="3.2" fill={LIGHT} opacity={0.55} />
            </>
          ) : (
            <>
              <Circle
                cx={thinking ? 50 : 48}
                cy={thinking ? 44 : 47}
                r="4.8"
                fill={INK}
              />
              <Circle
                cx={thinking ? 74 : 72}
                cy={thinking ? 44 : 47}
                r="4.8"
                fill={INK}
              />
              <Circle
                cx={thinking ? 51.6 : 49.6}
                cy={thinking ? 42.4 : 45.4}
                r="1.5"
                fill="#ffffff"
              />
              <Circle
                cx={thinking ? 75.6 : 73.6}
                cy={thinking ? 42.4 : 45.4}
                r="1.5"
                fill="#ffffff"
              />
            </>
          )}
          {/* mouth */}
          {smile ? (
            <Path d="M50 55 Q60 67 70 55 Z" fill={INK} />
          ) : thinking ? (
            <Path
              d="M54 59 L66 59"
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : (
            <Path
              d="M52 56 Q60 62 68 56"
              stroke={INK}
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          )}
          {/* neck, torso, chest light, resting left arm */}
          <Rect x="52" y="72" width="16" height="6" fill={LIGHT} />
          <Rect x="34" y="77" width="52" height="30" rx="12" fill={TEAL} />
          <Circle cx="60" cy="92" r="6.5" fill={LIGHT} />
          <Circle cx="60" cy="92" r="2.6" fill="#ffffff" />
          <Rect x="19" y="80" width="12" height="23" rx="6" fill={TEAL} />
          <Circle cx="25" cy="104" r="5" fill={LIGHT} />
        </Svg>

        {/* Right arm: the box is centred on the shoulder, so rotating the
            box swings the arm around the shoulder */}
        <Animated.View
          style={[abs(58, 52, 60, 60), { transform: [{ rotate: armAngle }] }]}
        >
          <Svg width={60 * k} height={60 * k} viewBox="0 0 60 60">
            <Rect x="24" y="28" width="12" height="23" rx="6" fill={TEAL} />
            <Circle cx="30" cy="52" r="5" fill={LIGHT} />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Thought dots (thinking) */}
      {thinking &&
        dots.map((dot, i) => (
          <Animated.View
            key={`dot-${i}`}
            style={[
              abs(86 + i * 11, 20 - i * 7, 8 + i * 2, 8 + i * 2),
              {
                borderRadius: 10 * k,
                backgroundColor: LIGHT,
                opacity: dot,
                transform: [
                  {
                    scale: dot.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.4, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}

      {/* Sparkles (success) */}
      {happy &&
        sparks.map((spark, i) => {
          const spots = [
            { x: 6, y: 18 },
            { x: 98, y: 22 },
            { x: 92, y: 64 },
          ];
          return (
            <Animated.View
              key={`spark-${i}`}
              style={[
                abs(spots[i].x, spots[i].y, 18, 18),
                {
                  opacity: spark,
                  transform: [
                    {
                      scale: spark.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.3, 1],
                      }),
                    },
                    {
                      rotate: spark.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["-30deg", "0deg"],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Svg width={18 * k} height={18 * k} viewBox="-9 -9 18 18">
                <Path
                  d="M0 -8 Q0 0 8 0 Q0 0 0 8 Q0 0 -8 0 Q0 0 0 -8 Z"
                  fill="#ffca28"
                />
              </Svg>
            </Animated.View>
          );
        })}
    </View>
  );
}
