// The FoodRescue mark, redrawn from assets/brand/foodrescue-mark.svg as a component.
import Svg, { G, Path } from "react-native-svg";

import { brand } from "../../theme";

export function BrandMark({ size = 88, color = brand.forest }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 320 320">
      <G fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M62 104 A105 105 0 0 1 232 75 M215 55 L240 73 L212 88" />
        <Path d="M258 216 A105 105 0 0 1 87 246 M105 265 L80 247 L108 232" />
        <Path d="M73 130 L160 110 L247 130 L232 222 L88 222Z" />
        <Path d="M73 130 L105 157 L160 173 L215 157 L247 130" />
        <Path d="M160 178 Q138 151 121 174 Q125 204 160 223 Q195 204 199 174 Q182 151 160 178Z" />
      </G>
    </Svg>
  );
}
