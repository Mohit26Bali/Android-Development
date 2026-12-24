import { TOUCH, type Colors } from "../../theme/tokens";
import { Icon, type IconName } from "./Icon";
import { Press } from "./Press";

interface Props {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: keyof Colors;
}

/** An icon on its own always needs a label, for screen readers. */
export function IconButton({ icon, label, onPress, tone = "text" }: Props) {
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={label}
      android_ripple={{ borderless: true, radius: TOUCH / 2 }}
      style={{ width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" }}
    >
      <Icon name={icon} size={24} tone={tone} />
    </Press>
  );
}
