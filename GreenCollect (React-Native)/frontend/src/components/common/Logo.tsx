import Svg, { G, Path, Rect } from "react-native-svg";

/** The GreenCollect app icon, from Docs/logo. The only place with teal and lime, so its colours are not in the theme. */
export function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* The thin edge keeps the pale tile visible on a pale screen */}
      <Rect x={1} y={1} width={98} height={98} rx={24} fill="#F0FDF4" stroke="#C5DBCC" strokeWidth={1.5} />
      <G strokeLinecap="round" strokeLinejoin="round">
        <Path d="M48 15A34 34 0 0 1 79 35M75 22L82 37L66 38" fill="none" stroke="#0D9488" strokeWidth={8} />
        <Path d="M82 51A34 34 0 0 1 51 82M61 82L47 84L51 68" fill="none" stroke="#15803D" strokeWidth={8} />
        <Path d="M35 78A34 34 0 0 1 17 47M14 61L16 45L31 52" fill="none" stroke="#A3E635" strokeWidth={8} />
        <Path d="M50 64C34 58 31 43 39 31C53 31 66 39 64 51C62 59 56 63 50 64Z" fill="#166534" />
        <Path d="M42 47C48 49 53 54 55 60" fill="none" stroke="#DCFCE7" strokeWidth={3} />
      </G>
    </Svg>
  );
}
