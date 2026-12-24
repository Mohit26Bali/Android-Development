import { View } from "react-native";

import type { Claim } from "../../models/claim";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Txt } from "../common/Txt";
import { Shape } from "../shape/Shape";

/** The code to show at the desk. */
export function PickupCard({ claim }: { claim: Claim }) {
  const s = useStyles();
  const code = claim.pickupCode!;
  return (
    <View style={s.card}>
      <View style={s.top}>
        <Shape category={claim.item.category} state="returned" size={72} behind="surface" drop />
        <View style={s.text}>
          <Txt variant="title">It is yours</Txt>
          <Txt>{claim.item.itemName}</Txt>
        </View>
      </View>
      <Txt variant="code" selectable adjustsFontSizeToFit numberOfLines={1} accessibilityLabel={`Pickup code ${code.split("").join(" ")}`}>{code}</Txt>
      <Txt>Show this code at the lost and found desk to pick it up.</Txt>
      {claim.decisionNote ? <Txt tone="muted">The desk says: {claim.decisionNote}</Txt> : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { padding: space.l, gap: space.s, borderRadius: radius.card, borderWidth: 2, borderColor: c.text, backgroundColor: c.surface },
  top: { flexDirection: "row", alignItems: "center", gap: space.l },
  text: { flex: 1 },
}));
