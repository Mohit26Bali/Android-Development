/**
 * Icon.tsx: draws one of the design system's icons.
 *
 * Layer:   component (reusable, no business logic)
 * Uses:    iconData.ts (the generated shapes), react-native-svg (to draw them), theme (default colour)
 * Used by: StatusBanner, TextField, and later most screens
 * Why:     icons are drawn from shapes (Lucide, 2px stroke on a 24 grid), so they stay sharp at any size and
 *          take any colour from the theme. The colour is chosen by the caller, never baked in.
 */
import { ComponentType, Fragment } from "react";
import Svg, { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";

import { colors } from "@/theme";
import { ICON_SHAPES, IconName, Shape } from "./iconData";

// One drawing component per shape name. The shape attributes are plain strings, which react-native-svg accepts.
type ShapeComponent = ComponentType<Record<string, string>>;
const SHAPE_COMPONENTS: Record<Shape["tag"], ShapeComponent> = {
  path: Path as unknown as ShapeComponent,
  circle: Circle as unknown as ShapeComponent,
  ellipse: Ellipse as unknown as ShapeComponent,
  line: Line as unknown as ShapeComponent,
  polyline: Polyline as unknown as ShapeComponent,
  polygon: Polygon as unknown as ShapeComponent,
  rect: Rect as unknown as ShapeComponent,
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 24, color = colors.text }: IconProps) {
  const shapes: readonly Shape[] = ICON_SHAPES[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {shapes.map((shape, index) => {
        const Component = SHAPE_COMPONENTS[shape.tag];
        return (
          <Fragment key={index}>
            <Component {...shape.attrs} />
          </Fragment>
        );
      })}
    </Svg>
  );
}
