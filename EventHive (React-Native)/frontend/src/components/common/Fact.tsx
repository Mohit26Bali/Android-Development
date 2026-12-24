import { View } from "react-native";

import { space, TOUCH } from "../../theme/tokens";
import { Icon, type IconName } from "./Icon";
import { Press } from "./Press";
import { Txt } from "./Txt";

const row = { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: TOUCH, paddingVertical: space.xs } as const;

/** One line of information with its icon. With onPress it is a button. */
export function Fact({ icon, text, onPress }: { icon: IconName; text: string; onPress?: () => void }) {
  if (onPress) {
    return (
      <Press style={row} accessibilityLabel={text} onPress={onPress}>
        <Icon name={icon} />
        <Txt variant="strong" style={{ flex: 1 }}>{text}</Txt>
      </Press>
    );
  }
  return (
    <View style={row}>
      <Icon name={icon} tone="muted" />
      <Txt style={{ flex: 1 }} selectable>{text}</Txt>
    </View>
  );
}
