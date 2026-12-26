/**
 * Shapes.tsx: draws a list of generated SVG shapes.
 *
 * Layer:   component (internal helper)
 * Uses:    react-native-svg, iconData.ts (the Shape type)
 * Used by: Icon.tsx and Illustration.tsx
 * Why:     both the icons and the plan drawings are stored as plain lists of shapes (see scripts/make-icons.js).
 *          This one place turns a shape's name ("rect", "path"...) into the matching react-native-svg component,
 *          so Icon and Illustration do not repeat it.
 */
import { ComponentType, Fragment } from "react";
import { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";

import { Shape } from "./iconData";

// The shape attributes are plain strings, which react-native-svg accepts.
type ShapeComponent = ComponentType<Record<string, string>>;
const COMPONENTS: Record<Shape["tag"], ShapeComponent> = {
  path: Path as unknown as ShapeComponent,
  circle: Circle as unknown as ShapeComponent,
  ellipse: Ellipse as unknown as ShapeComponent,
  line: Line as unknown as ShapeComponent,
  polyline: Polyline as unknown as ShapeComponent,
  polygon: Polygon as unknown as ShapeComponent,
  rect: Rect as unknown as ShapeComponent,
};

export function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return (
    <>
      {shapes.map((shape, index) => {
        const Component = COMPONENTS[shape.tag];
        return (
          <Fragment key={index}>
            <Component {...shape.attrs} />
          </Fragment>
        );
      })}
    </>
  );
}
