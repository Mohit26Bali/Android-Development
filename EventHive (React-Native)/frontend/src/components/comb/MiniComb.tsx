import Svg, { Polygon } from "react-native-svg";

import type { EventInfo } from "../../models/event";
import { useColors } from "../../theme/useTheme";
import { centre, hexagon, R, sizeOf } from "./layout";

const CELLS = 8;

/** How full an event is, in one short row. The words next to it say it exactly. */
export function MiniComb({ event: e }: { event: EventInfo }) {
  const c = useColors();
  const share = Math.round((e.seatsTaken / e.capacity) * CELLS);
  const taken = e.seatsLeft === 0 ? CELLS : Math.min(Math.max(share, e.seatsTaken > 0 ? 1 : 0), CELLS - 1);
  const { width, height } = sizeOf(CELLS, CELLS);
  return (
    <Svg width={(width * 13) / height} height={13} viewBox={`0 0 ${width} ${height}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: CELLS }, (_, i) => {
        const { x, y } = centre(i, CELLS);
        const filled = i < taken;
        const yours = e.mine?.status === "ACTIVE" && i === taken - 1;
        return <Polygon key={i} points={hexagon(x, y, filled ? R - 1 : R - 2)} fill={yours ? c.yours : filled ? c.taken : "none"} stroke={filled ? "none" : c.free} strokeWidth={filled ? 0 : 2} />;
      })}
    </Svg>
  );
}
