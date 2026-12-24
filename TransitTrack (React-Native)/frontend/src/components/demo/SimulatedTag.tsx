import { View } from "react-native";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** Must be visible wherever a pretend bus influences a time. */
export function SimulatedTag({ onRoute = false }: { onRoute?: boolean }) {
  const s = useStyles();
  const tone = onRoute ? "onRoute" : "text";
  return (
    <View style={[s.tag, onRoute && s.onRoute]}>
      <Icon name="flask-outline" size={16} tone={tone} />
      <Txt variant="label" tone={tone}>Simulated</Txt>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  tag: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, borderWidth: 1, borderColor: c.text, borderRadius: radius.control, paddingHorizontal: space.s, paddingVertical: 2 },
  onRoute: { borderColor: c.onRoute },
}));
