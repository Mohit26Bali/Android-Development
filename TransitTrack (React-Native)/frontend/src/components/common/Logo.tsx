import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/** The TransitTrack app icon, from Docs/logo. Its colours belong to the picture, so they are not in the theme. */
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={2} y={2} width={96} height={96} rx={24} fill="#F8FAFC" />
      <G strokeLinecap="round" strokeLinejoin="round">
        <Path d="M50 88C39 73 22 55 22 37A28 28 0 1 1 78 37C78 55 61 73 50 88Z" fill="#EAF2FF" stroke="#1D4ED8" strokeWidth={6} />
        <Path d="M34 49C42 49 43 34 52 34C60 34 59 47 68 47" fill="none" stroke="#0F766E" strokeWidth={5} />
        <Circle cx={34} cy={49} r={5.5} fill="#0F766E" stroke="#FFFFFF" strokeWidth={2} />
        <Circle cx={68} cy={47} r={5.5} fill="#F59E0B" stroke="#FFFFFF" strokeWidth={2} />
      </G>
    </Svg>
  );
}
