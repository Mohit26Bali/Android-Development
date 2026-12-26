/**
 * Illustration.tsx: draws one of the design system's plan drawings (court, hall, meeting room).
 *
 * Layer:   component
 * Uses:    illustrationData.ts (the generated drawings), Shapes.tsx, react-native-svg
 * Used by: FacilityImage (when a facility has no photo) and EmptyState
 * Why:     top-down plans in petrol lines on pale petrol, with no people. They fill whatever box they are put in
 *          (the box decides the size), so the same drawing works on a card, a detail header or an empty screen.
 */
import Svg from "react-native-svg";

import { ILLUSTRATIONS, IllustrationName } from "./illustrationData";
import { Shapes } from "./Shapes";

export function Illustration({ name }: { name: IllustrationName }) {
  const drawing = ILLUSTRATIONS[name];
  return (
    <Svg width="100%" height="100%" viewBox={drawing.viewBox} preserveAspectRatio="xMidYMid slice">
      <Shapes shapes={drawing.shapes} />
    </Svg>
  );
}
