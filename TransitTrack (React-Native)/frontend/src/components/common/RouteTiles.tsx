import { View } from "react-native";

import type { Route } from "../../models/route";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Icon } from "./Icon";
import { Press } from "./Press";
import { Txt } from "./Txt";

interface Props {
  routes: Route[];
  selectedId: number | undefined;
  onSelect: (id: number) => void;
  /** Adds the number of current alerts under each route. */
  showState?: boolean;
}

/** All routes side by side, each in its colour. Once one is chosen the others step back. */
export function RouteTiles({ routes, selectedId, onSelect, showState = false }: Props) {
  const s = useStyles();
  return (
    <View style={s.row}>
      {routes.map((r) => {
        const selected = r.id === selectedId;
        const state = r.currentAlerts === 0 ? "no alerts" : r.currentAlerts === 1 ? "1 alert" : `${r.currentAlerts} alerts`;
        return (
          <Press
            key={r.id}
            onPress={() => {
              haptic.choose();
              onSelect(r.id);
            }}
            accessibilityState={{ selected }}
            accessibilityLabel={`Route ${r.routeNumber}, ${r.origin} to ${r.destination}${showState ? `, ${state}` : ""}`}
            style={[s.tile, { backgroundColor: r.color }, selectedId !== undefined && !selected && s.back, selected && s.selected]}
          >
            <Txt variant="title" tone="onRoute" maxFontSizeMultiplier={1.1}>{r.routeNumber}</Txt>
            {showState ? (
              <View style={s.state}>
                <Icon name={r.currentAlerts ? "alert-circle" : "check"} size={16} tone="onRoute" />
                {r.currentAlerts ? <Txt variant="label" tone="onRoute" maxFontSizeMultiplier={1.1}>{r.currentAlerts}</Txt> : null}
              </View>
            ) : null}
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", gap: space.s },
  tile: { flex: 1, minHeight: 64, borderRadius: radius.control + 4, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 3, borderColor: "transparent" },
  selected: { borderColor: c.text },
  back: { opacity: 0.45 },
  state: { flexDirection: "row", alignItems: "center", gap: 2 },
}));
