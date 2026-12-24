import { View } from "react-native";

import type { CategoryCode } from "../../models/event";
import { space, type Colors } from "../../theme/tokens";
import { CATEGORIES } from "../../utils/words";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

export function CategoryLine({ category, tone = "muted" }: { category: CategoryCode; tone?: keyof Colors }) {
  const { icon, label } = CATEGORIES[category];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs + 2 }}>
      <Icon name={icon} size={18} tone={tone} />
      <Txt variant="label" tone={tone}>{label}</Txt>
    </View>
  );
}
