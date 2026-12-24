import { useNavigation } from "@react-navigation/native";
import { memo } from "react";
import { View } from "react-native";

import type { Item } from "../../models/item";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { dateInText } from "../../utils/date";
import { lostOrFound, spoken } from "../../utils/words";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { Shape, stateOf } from "../shape/Shape";

/** One thing on the board, with its label underneath. */
export const ItemTile = memo(function ItemTile({ item }: { item: Item }) {
  const s = useStyles();
  const navigation = useNavigation();
  return (
    <Press style={s.tile} accessibilityLabel={spoken(item)} onPress={() => navigation.navigate("ItemDetails", { id: item.id })}>
      <View style={s.shape}>
        <Shape category={item.category} state={stateOf(item)} size={108} />
      </View>
      <View style={s.plate}>
        <Txt variant="label" tone="muted">{lostOrFound(item)}</Txt>
        <Txt variant="strong" numberOfLines={2}>{item.itemName}</Txt>
        <Txt variant="small" tone="muted">{item.location.name}</Txt>
        <Txt variant="small" tone="muted">{dateInText(item.eventDate).replace(/^./, (x) => x.toUpperCase())}</Txt>
      </View>
    </Press>
  );
});

const useStyles = createStyles((c) => ({
  tile: { flex: 1, borderRadius: radius.card, overflow: "hidden" },
  shape: { alignItems: "center", paddingVertical: space.m },
  plate: { flexGrow: 1, padding: space.m, borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
}));
