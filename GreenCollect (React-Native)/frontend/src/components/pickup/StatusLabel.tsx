import { View } from "react-native";

import type { Status } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";
import { statusIcon, statusWord } from "./status";

export function StatusLabel({ status }: { status: Status }) {
  const tone = status === "CANCELLED" ? "muted" : "text";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs }}>
      <Icon name={statusIcon[status]} size={18} tone={tone} />
      <Txt variant="label" tone={tone}>{statusWord[status]}</Txt>
    </View>
  );
}
