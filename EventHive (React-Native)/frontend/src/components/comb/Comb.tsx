import { View } from "react-native";
import Svg, { Polygon } from "react-native-svg";

import type { EventInfo } from "../../models/event";
import { space } from "../../theme/tokens";
import { useColors } from "../../theme/useTheme";
import { Txt } from "../common/Txt";
import { cellsFor, centre, hexagon, R, sizeOf } from "./layout";

const COLUMNS = 12;

/** The event's seats as a honeycomb: filled = taken, outline = free, coral = yours. For a dark panel. */
export function Comb({ event: e }: { event: EventInfo }) {
  const c = useColors();
  const { unit, total, taken } = cellsFor(e.capacity, e.seatsTaken);
  const mine = e.mine?.status === "ACTIVE";
  const columns = Math.min(COLUMNS, Math.max(6, Math.ceil(Math.sqrt(total * 2.2))));
  const { width, height } = sizeOf(total, columns);
  return (
    <View style={{ gap: space.s }} accessible accessibilityRole="image" accessibilityLabel={`${e.seatsTaken} of ${e.capacity} seats taken${mine ? ", one of them is yours" : ""}`}>
      <Svg viewBox={`-1 -1 ${width + 2} ${height + 2}`} style={{ width: "100%", maxWidth: width * 1.75, aspectRatio: (width + 2) / (height + 2) }}>
        {Array.from({ length: total }, (_, i) => {
          const { x, y } = centre(i, columns);
          const yours = mine && i === taken - 1;
          const filled = i < taken;
          return (
            <Polygon
              key={i}
              points={hexagon(x, y, filled ? R - 1 : R - 1.75)}
              fill={yours ? c.yours : filled ? c.takenOnPanel : "none"}
              stroke={yours ? c.onPanel : filled ? "none" : c.freeOnPanel}
              strokeWidth={yours ? 2 : filled ? 0 : 1.5} // the white edge shows it without seeing the colour
            />
          );
        })}
      </Svg>
      <Txt variant="small" tone="onPanelMuted">
        {e.seatsTaken} of {e.capacity} taken{unit > 1 ? `. One cell is ${unit} seats` : ""}{mine ? ". Coral is yours" : ""}
      </Txt>
    </View>
  );
}
