import { View } from "react-native";

import type { Arrival } from "../../models/live";
import type { RouteStop } from "../../models/route";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { ArrivalTime } from "../arrival/ArrivalTime";
import { arrivalSpoken } from "../arrival/arrivalText";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { RAIL_WIDTH } from "./TheLine";

interface Props {
  stop: RouteStop;
  arrival: Arrival | undefined;
  height: number;
  selected: boolean;
  onPress: () => void;
}

/** One stop next to the line. Without live data it falls back to the planned time that came with the timetable. */
export function StopRow({ stop, arrival, height, selected, onPress }: Props) {
  const s = useStyles();
  const shown: Arrival = arrival ?? {
    stopId: stop.stopId, sequenceNumber: stop.sequenceNumber, plannedTime: stop.plannedTime,
    confidence: "SCHEDULED", minMinutes: null, maxMinutes: null,
  };
  return (
    <Press
      onPress={() => {
        haptic.choose();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${stop.name}, ${arrivalSpoken(shown)}`}
      style={[s.row, { height }]}
    >
      <View style={s.name}>
        <Txt variant={selected ? "heading" : "strong"} tone={selected ? "action" : "text"} numberOfLines={1}>
          {stop.name}
        </Txt>
        <Txt variant="small" tone="muted" numberOfLines={1}>
          {selected ? "Your stop" : stop.area}
        </Txt>
      </View>
      <ArrivalTime arrival={shown} />
    </Press>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: "row", alignItems: "center", marginLeft: RAIL_WIDTH, paddingLeft: space.s, gap: space.m },
  name: { flex: 1 },
}));
