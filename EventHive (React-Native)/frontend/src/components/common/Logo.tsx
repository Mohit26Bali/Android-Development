import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/** The EventHive app icon, from Docs/logo. The only gradient in the app, so its colours are not in the theme. */
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="hive" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#6D4AFF" />
          <Stop offset="1" stopColor="#F05AA6" />
        </LinearGradient>
      </Defs>
      {/* The thin edge keeps the dark tile visible on a dark panel */}
      <Rect x={5} y={5} width={502} height={502} rx={112} fill="#211B4A" stroke="#6A60A3" strokeWidth={8} />
      <G strokeLinecap="round" strokeLinejoin="round">
        <Path d="M256 76c-104 0-180 80-180 180s76 180 180 180c70 0 129-38 160-92" fill="none" stroke="url(#hive)" strokeWidth={34} />
        <Path d="M399 156l25 82-82-20" fill="none" stroke="#FF8066" strokeWidth={28} />
        <Circle cx={256} cy={256} r={104} fill="#F1EDFF" />
        <Path d="M183 261l73-58 73 58v72H183z" fill="url(#hive)" />
        <Path d="M216 333v-57h80v57" fill="none" stroke="#FFFFFF" strokeWidth={17} />
        <Circle cx={256} cy={176} r={15} fill="#FF8066" />
        <Circle cx={169} cy={190} r={12} fill="#F05AA6" />
        <Circle cx={343} cy={190} r={12} fill="#6D4AFF" />
      </G>
    </Svg>
  );
}
