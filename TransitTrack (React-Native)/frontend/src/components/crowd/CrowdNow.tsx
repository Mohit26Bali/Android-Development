import { View } from "react-native";

import type { Crowd } from "../../models/live";
import { space } from "../../theme/tokens";
import { Txt } from "../common/Txt";
import { crowdLabel, crowdSource } from "./crowdText";
import { People } from "./People";

/** How full it is, and who says so. For use on the coloured panel. */
export function CrowdNow({ crowd }: { crowd: Crowd }) {
  return (
    <View accessible accessibilityLabel={`${crowdLabel[crowd.level]}, according to ${crowdSource(crowd)}`} style={{ flexDirection: "row", alignItems: "center", gap: space.s, flexWrap: "wrap" }}>
      <People level={crowd.level} tone="onRoute" />
      <Txt variant="strong" tone="onRoute">{crowdLabel[crowd.level]}</Txt>
      <Txt variant="small" tone="onRouteMuted">{crowdSource(crowd)}</Txt>
    </View>
  );
}
