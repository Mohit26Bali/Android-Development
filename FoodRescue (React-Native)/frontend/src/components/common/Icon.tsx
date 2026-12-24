// Draws one of the 12 brand icons (the green and orange duotone set).
//
//   <Icon name="home" />                       decorative, 24 px
//   <Icon name="reserve" size={28} />          bigger
//   <Icon name="logout" label="Log out" />     read aloud by screen readers
//   <Icon name="profile" muted />              softer, e.g. for an inactive tab
//
// The colours are part of the icon design, so there is deliberately no `color` prop.
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { components } from "../../theme";
import { iconData, IconName, IconShape } from "./icons/iconData";

interface IconProps {
  name: IconName; // a misspelled name is a TypeScript error
  size?: number; // width and height in px
  label?: string; // give it when the icon is the only thing telling the user what something is
  muted?: boolean; // 55% opacity, for inactive items
}

export function Icon({ name, size = components.icon.md + 2, label, muted = false }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      opacity={muted ? 0.55 : 1}
      // With no label the icon is decoration: screen readers skip it and read the text beside it
      accessible={!!label}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      {iconData[name].map((shape, index) => renderShape(shape, index))}
    </Svg>
  );
}

// Each shape in iconData is a path, a circle or a rectangle with its own colours.
function renderShape(shape: IconShape, key: number) {
  const paint = { fill: shape.fill, stroke: shape.stroke, strokeWidth: shape.strokeWidth };
  switch (shape.type) {
    case "path":
      return <Path key={key} d={shape.d} {...paint} />;
    case "circle":
      return <Circle key={key} cx={shape.cx} cy={shape.cy} r={shape.r} {...paint} />;
    case "rect":
      return <Rect key={key} x={shape.x} y={shape.y} width={shape.width} height={shape.height} rx={shape.rx} {...paint} />;
  }
}
