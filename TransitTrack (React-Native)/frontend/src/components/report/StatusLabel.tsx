import { View } from "react-native";

import { statusText, type ReportStatus } from "../../models/report";
import type { Colors } from "../../theme/tokens";
import { Icon, type IconName } from "../common/Icon";
import { Txt } from "../common/Txt";

const look: Record<ReportStatus, { icon: IconName; tone: keyof Colors }> = {
  OPEN: { icon: "circle-outline", tone: "text" },
  IN_REVIEW: { icon: "circle-half-full", tone: "action" },
  RESOLVED: { icon: "check-circle", tone: "muted" },
};

export function StatusLabel({ status }: { status: ReportStatus }) {
  const { icon, tone } = look[status];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Icon name={icon} size={16} tone={tone} />
      <Txt variant="label" tone={tone}>{statusText[status]}</Txt>
    </View>
  );
}
