import { View } from "react-native";

import type { Item } from "../../models/item";
import { space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { lostOrFound, whereAndWhen } from "../../utils/words";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { Shape, stateOf } from "../shape/Shape";

interface Props {
  item: Item;
  /** Instead of "Lost. Library, yesterday" */
  detail?: string;
  onPress: () => void;
}

/** One thing in a list. */
export function ItemRow({ item, detail = `${lostOrFound(item)}. ${whereAndWhen(item)}`, onPress }: Props) {
  const s = useStyles();
  return (
    <Press style={s.row} accessibilityLabel={`${item.itemName}. ${detail}`} onPress={onPress}>
      <Shape category={item.category} state={stateOf(item)} size={44} />
      <View style={s.text}>
        <Txt variant="strong">{item.itemName}</Txt>
        <Txt variant="small" tone="muted">{detail}</Txt>
      </View>
      <Icon name="chevron-right" tone="muted" />
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, minHeight: TOUCH + 16, paddingVertical: space.s, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1 },
}));
