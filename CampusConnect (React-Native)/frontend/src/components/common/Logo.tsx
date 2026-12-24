import Svg, { Circle, Path, Rect } from "react-native-svg";

/** The CampusConnect mark, from Docs/logo. The only place with violet, so its colours are not in the theme. */
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="8 8 112 112" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={8} y={8} width={112} height={112} rx={30} fill="#172554" />
      <Path d="M78 31H49c-15 0-26 11-26 26v13c0 15 11 26 26 26h10" fill="none" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" />
      <Path d="M50 47h29c15 0 26 11 26 26v2c0 15-11 26-26 26H68" fill="none" stroke="#A78BFA" strokeWidth={11} strokeLinecap="round" />
      <Path d="M53 65l21 11" stroke="#6D5AE6" strokeWidth={5} strokeLinecap="round" />
      <Circle cx={47} cy={64} r={7} fill="#6D5AE6" />
      <Circle cx={81} cy={78} r={7} fill="#FFFFFF" />
    </Svg>
  );
}
