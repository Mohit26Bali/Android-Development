/**
 * Logo.tsx: the VenueHub mark (the "Open Space" doorway): two slabs with a doorway between them.
 *
 * Layer:   component
 * Uses:    react-native-svg, assets/brand/doorway-mark.json (the shape, shared with the icon and splash generator), theme
 * Used by: LoginScreen (and any screen that wants the brand)
 * Why:     drawn as a vector, so it is sharp at any size, unlike the old picture file. `tone="dark"` is for use ON navy: the left
 *          slab turns ivory so it does not vanish. Corners are rounded by turning each corner of the polygon into a short curve.
 */
import Svg, { Path } from "react-native-svg";

import mark from "../../../assets/brand/doorway-mark.json";

type Point = [number, number];

// A closed shape through the points, each corner cut back by `radius` and joined with a curve.
function roundedPath(points: Point[], radius: number): string {
  const n = points.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = points[(i + n - 1) % n];
    const here = points[i];
    const next = points[(i + 1) % n];
    const back = toward(here, prev, radius);
    const forward = toward(here, next, radius);
    d += `${i === 0 ? "M" : "L"}${back[0]} ${back[1]} Q${here[0]} ${here[1]} ${forward[0]} ${forward[1]} `;
  }
  return `${d}Z`;
}

// The point `distance` from `from` along the line towards `to` (or `to` itself when closer).
function toward(from: Point, to: Point, distance: number): Point {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  const t = Math.min(distance, length / 2) / length;
  return [Math.round((from[0] + dx * t) * 100) / 100, Math.round((from[1] + dy * t) * 100) / 100];
}

const NAVY_PATH = roundedPath(mark.navy as Point[], mark.radius);
const TEAL_PATH = roundedPath(mark.teal as Point[], mark.radius);

export function Logo({ size = 72, tone = "light" }: { size?: number; tone?: "light" | "dark" }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${mark.viewBox} ${mark.viewBox}`} accessibilityLabel="VenueHub">
      <Path d={NAVY_PATH} fill={tone === "dark" ? mark.colors.ivory : mark.colors.navy} />
      <Path d={TEAL_PATH} fill={mark.colors.teal} />
    </Svg>
  );
}
