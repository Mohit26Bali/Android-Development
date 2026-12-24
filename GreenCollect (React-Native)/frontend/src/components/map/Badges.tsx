import { View } from "react-native";

import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** A stop on the map: a number, or a house. */
export function PinBadge({ label, chosen }: { label: string; chosen: boolean }) {
  const s = useStyles();
  const tone = chosen ? "background" : "text";
  return (
    <View style={[s.pin, chosen && s.chosen]}>
      {label === "home" ? <Icon name="home" size={20} tone={tone} /> : <Txt variant="strong" tone={tone} allowFontScaling={false}>{label}</Txt>}
    </View>
  );
}

export function TruckBadge({ lost }: { lost: boolean }) {
  const s = useStyles();
  return (
    <View style={[s.truck, lost && s.lost]}>
      <Icon name="truck" size={24} tone={lost ? "ageing" : "onPlate"} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  pin: { minWidth: 36, height: 36, paddingHorizontal: 8, borderRadius: 8, borderWidth: 3, borderColor: c.action, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  chosen: { backgroundColor: c.action },
  truck: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: c.onPlate, backgroundColor: c.plate, alignItems: "center", justifyContent: "center" },
  lost: { borderColor: c.ageing, backgroundColor: c.surface },
}));
