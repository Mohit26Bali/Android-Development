import { ActivityIndicator, View } from "react-native";

import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles, useColors } from "../../theme/useTheme";
import { Icon, type IconName } from "./Icon";
import { Press } from "./Press";
import { Txt } from "./Txt";

interface Props {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary";
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  grow?: boolean;
}

export function Button({ label, onPress, kind = "primary", icon, busy = false, disabled = false, grow = false }: Props) {
  const s = useStyles();
  const colors = useColors();
  const tone = kind === "primary" ? "background" : "text";
  return (
    <Press
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      style={[s.button, kind === "primary" ? s.primary : s.secondary, grow && s.grow, disabled && s.disabled]}
    >
      <View style={s.content}>
        {busy ? <ActivityIndicator color={colors[tone]} /> : icon ? <Icon name={icon} tone={tone} size={20} /> : null}
        <Txt variant="strong" tone={tone} maxFontSizeMultiplier={1.5} style={s.label}>
          {label}
        </Txt>
      </View>
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  button: { minHeight: TOUCH + 4, borderRadius: radius.control, justifyContent: "center", paddingHorizontal: space.l, paddingVertical: space.s, overflow: "hidden" },
  primary: { backgroundColor: c.action },
  secondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  grow: { flex: 1 },
  disabled: { opacity: 0.5 },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.s },
  label: { flexShrink: 1, textAlign: "center" },
}));
