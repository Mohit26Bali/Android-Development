import { View } from "react-native";

import type { CrowdLevel } from "../../models/live";
import type { Colors } from "../../theme/tokens";
import { Icon } from "../common/Icon";
import { crowdPeople } from "./crowdText";

/** One, two or three filled figures. */
export function People({ level, tone, size = 20 }: { level: CrowdLevel; tone: keyof Colors; size?: number }) {
  return (
    <View style={{ flexDirection: "row" }}>
      {[1, 2, 3].map((n) => (
        <Icon key={n} name={n <= crowdPeople[level] ? "account" : "account-outline"} size={size} tone={tone} />
      ))}
    </View>
  );
}
