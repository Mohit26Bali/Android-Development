import type { ReactNode } from "react";
import { View } from "react-native";

import { space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Icon } from "./Icon";
import { Press } from "./Press";
import { Txt } from "./Txt";

interface Props {
  title: string;
  detail?: string;
  leading?: ReactNode;
  selected: boolean;
  onPress: () => void;
}

/** A full-width option in a list where one can be chosen. */
export function ChoiceRow({ title, detail, leading, selected, onPress }: Props) {
  const s = useStyles();
  return (
    <Press
      onPress={() => {
        haptic.choose();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityState={{ checked: selected }}
      style={s.row}
    >
      {leading}
      <View style={s.text}>
        <Txt variant="strong">{title}</Txt>
        {detail ? <Txt variant="small" tone="muted">{detail}</Txt> : null}
      </View>
      <Icon name={selected ? "radiobox-marked" : "radiobox-blank"} tone={selected ? "action" : "muted"} />
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: TOUCH + 8, paddingVertical: space.s, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1 },
}));
