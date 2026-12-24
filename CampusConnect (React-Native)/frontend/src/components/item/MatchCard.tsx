import { useNavigation } from "@react-navigation/native";
import { View } from "react-native";

import type { Match } from "../../models/item";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { whereAndWhen, why } from "../../utils/words";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { Shape, stateOf } from "../shape/Shape";

/** The one yellow thing in the app: this could be yours. It always says why. */
export function MatchCard({ match, title }: { match: Match; title?: string }) {
  const s = useStyles();
  const navigation = useNavigation();
  const { item } = match;
  return (
    <Press style={s.card} accessibilityLabel={`${title ? `${title} ` : ""}${item.itemName}. ${whereAndWhen(item)}. ${why(match)}`} onPress={() => navigation.navigate("ItemDetails", { id: item.id })}>
      <Shape category={item.category} state={stateOf(item)} size={56} tone="onMatch" />
      <View style={s.text}>
        {title ? <Txt variant="heading" tone="onMatch">{title}</Txt> : null}
        <Txt variant="strong" tone="onMatch">{item.itemName}</Txt>
        <Txt variant="small" tone="onMatch">{whereAndWhen(item)}</Txt>
        <Txt variant="small" tone="onMatch">{why(match)}</Txt>
      </View>
      <Icon name="chevron-right" tone="onMatch" />
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  card: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.m, borderRadius: radius.card, backgroundColor: c.match, overflow: "hidden" },
  text: { flex: 1 },
}));
